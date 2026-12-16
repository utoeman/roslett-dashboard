import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { recategorizeSku } from '@roslett/core';
import { schema, useDb } from '../../db/client.js';
import {
  createVariantSchema,
  updateProductSchema,
  updateVariantSchema,
} from '../../../shared/schemas/product.js';
import { readJsonBody, readId, requireFound } from '../../utils/validation.js';
import { badRequest, databaseError } from '../../utils/errors.js';
import { centsToNumeric } from '../../utils/money.js';
import { buildVariantRows, loadProduct, variantSku } from '../../utils/products.js';

/** Product fields and variant changes in one call, so the form saves atomically. */
const bodySchema = updateProductSchema.extend({
  newVariants: z.array(createVariantSchema).optional(),
  updatedVariants: z.array(updateVariantSchema).optional(),
});

/**
 * Updates a product in one transaction. The color is fixed; a new size rebuilds
 * the variant's SKU (G43), a new category the category segment of every SKU
 * (G37). Variants are archived via `archivedAt`.
 */
export default defineEventHandler(async (event) => {
  const id = readId(event);
  const input = await readJsonBody(event, bodySchema);
  const db = useDb();

  const existing = requireFound(
    await db.query.products.findFirst({
      where: eq(schema.products.id, id),
      columns: { id: true, number: true, categoryId: true },
      with: { category: { columns: { code: true } } },
    }),
    'Das Produkt',
  );

  let newCategory: { id: string; code: string } | null = null;
  if (input.categoryId !== undefined && input.categoryId !== existing.categoryId) {
    const category = await db.query.categories.findFirst({
      where: eq(schema.categories.id, input.categoryId),
      columns: { id: true, code: true, archivedAt: true },
    });
    if (category === undefined || category.archivedAt !== null) {
      throw badRequest('Die Kategorie gibt es nicht oder sie ist archiviert.', {
        categoryId: 'Kategorie nicht verfügbar.',
      });
    }
    newCategory = { id: category.id, code: category.code };
  }

  const { newVariants, updatedVariants, categoryId: _categoryId, ...fields } = input;
  const categoryCode = newCategory?.code ?? existing.category.code;

  // Missing fields mean "unchanged", not null.
  const productChanges: Record<string, unknown> = {};
  if (fields.name !== undefined) productChanges.name = fields.name;
  if (fields.description !== undefined) productChanges.description = fields.description;
  if (fields.basePriceGross !== undefined) productChanges.basePriceGross = centsToNumeric(fields.basePriceGross);
  if (fields.vatCategory !== undefined) productChanges.vatCategory = fields.vatCategory;
  if (fields.careNotes !== undefined) productChanges.careNotes = fields.careNotes;
  if (fields.safetyNotes !== undefined) productChanges.safetyNotes = fields.safetyNotes;
  if (fields.internalNote !== undefined) productChanges.internalNote = fields.internalNote;
  if (fields.archivedAt !== undefined) productChanges.archivedAt = fields.archivedAt;

  try {
    return await db.transaction(async (tx) => {
      if (newCategory !== null) productChanges.categoryId = newCategory.id;
      if (Object.keys(productChanges).length > 0) {
        await tx.update(schema.products).set(productChanges).where(eq(schema.products.id, id));
      }

      // Archived variants too, so every SKU carries the current category code.
      if (newCategory !== null) {
        const variants = await tx.query.variants.findMany({
          where: eq(schema.variants.productId, id),
          columns: { id: true, sku: true },
        });
        for (const variant of variants) {
          await tx
            .update(schema.variants)
            .set({ sku: recategorizeSku(variant.sku, newCategory.code) })
            .where(eq(schema.variants.id, variant.id));
        }
      }

      if (newVariants && newVariants.length > 0) {
        await tx
          .insert(schema.variants)
          .values(await buildVariantRows(tx, existing, categoryCode, newVariants, 'newVariants'));
      }

      for (const [index, variant] of (updatedVariants ?? []).entries()) {
        const current = await tx.query.variants.findFirst({
          where: eq(schema.variants.id, variant.id),
          columns: { productId: true, size: true },
          with: { color: { columns: { code: true } } },
        });
        if (current === undefined || current.productId !== id) {
          throw badRequest('Die Variante gehört nicht zu diesem Produkt.');
        }

        const changes: Record<string, unknown> = {};
        if (variant.size !== undefined && variant.size !== current.size) {
          changes.size = variant.size;
          changes.sku = variantSku(
            { categoryCode, productNumber: existing.number, colorCode: current.color?.code ?? null, size: variant.size },
            `updatedVariants.${index}.size`,
          );
        }
        if (variant.priceGross !== undefined) changes.priceGross = centsToNumeric(variant.priceGross);
        if (variant.minimumStock !== undefined) changes.minimumStock = variant.minimumStock;
        if (variant.archivedAt !== undefined) changes.archivedAt = variant.archivedAt;
        for (const key of ['fiber', 'fiberFilling', 'originCountry', 'hsCode', 'weightGrams'] as const) {
          if (variant[key] !== undefined) changes[key] = variant[key];
        }
        if (Object.keys(changes).length > 0) {
          await tx.update(schema.variants).set(changes).where(eq(schema.variants.id, variant.id));
        }
      }

      return requireFound(await loadProduct(tx, id), 'Das Produkt');
    });
  } catch (error) {
    throw databaseError(error, 'Produkt ändern');
  }
});
