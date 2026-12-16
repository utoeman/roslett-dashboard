import { describe, expect, it } from 'vitest';
import {
  ProductPushError,
  buildProductSet,
  diffProductSet,
  keepShopMetafields,
  productHandle,
  type ProductPushProduct,
  type ProductSetInput,
} from '../src/shopify-product';

const manufacturer = { name: 'Roslett', address: 'Musterstr. 1, 10115 Berlin', email: 'info@example.com' };

const product = (extra: Partial<ProductPushProduct> = {}): ProductPushProduct => ({
  number: 12,
  name: 'Leinenkissen',
  description: 'Weich\nund fest',
  categoryName: 'Kissen',
  textile: true,
  careNotes: '40 °C',
  safetyNotes: null,
  archived: false,
  shopifyProductId: null,
  shopifyCategoryId: null,
  variants: [
    { sku: 'ROS-KIS-0012-SAN-4545', colorName: 'Sand', size: '45×45', priceGross: 3990, fiber: '100 % Leinen', fiberFilling: null, hsCode: '630492', originCountry: 'PT', weightGrams: 850, shopifyVariantId: null },
    { sku: 'ROS-KIS-0012-SAN-5050', colorName: 'Sand', size: '50×50', priceGross: 4490, fiber: '100 % Leinen', fiberFilling: null, hsCode: null, originCountry: null, weightGrams: null, shopifyVariantId: null },
  ],
  ...extra,
});

describe('buildProductSet', () => {
  it('legt ein neues Produkt als Entwurf mit Handle, Optionen und Metafeldern an', () => {
    const { input, warnings } = buildProductSet(product(), manufacturer);
    expect(warnings).toEqual([]);
    expect(input).toMatchObject({
      handle: 'leinenkissen-0012',
      title: 'Leinenkissen',
      descriptionHtml: 'Weich<br>und fest',
      vendor: 'Roslett',
      productType: 'Kissen',
      status: 'DRAFT',
      productOptions: [
        { name: 'Farbe', values: [{ name: 'Sand' }] },
        { name: 'Größe', values: [{ name: '45×45' }, { name: '50×50' }] },
      ],
    });
    expect(input.id).toBeUndefined();
    expect(input.metafields).toEqual([
      { namespace: 'custom', key: 'fiber', type: 'multi_line_text_field', value: '100 % Leinen' },
      { namespace: 'custom', key: 'care_instructions', type: 'multi_line_text_field', value: '40 °C' },
      { namespace: 'custom', key: 'manufacturer', type: 'multi_line_text_field', value: 'Roslett\nMusterstr. 1, 10115 Berlin\ninfo@example.com' },
    ]);
    expect(input.variants[0]).toEqual({
      sku: 'ROS-KIS-0012-SAN-4545',
      price: '39.90',
      taxable: true,
      optionValues: [
        { optionName: 'Farbe', name: 'Sand' },
        { optionName: 'Größe', name: '45×45' },
      ],
      inventoryItem: {
        tracked: true,
        requiresShipping: true,
        harmonizedSystemCode: '630492',
        countryCodeOfOrigin: 'PT',
        measurement: { weight: { value: 850, unit: 'GRAMS' } },
      },
      metafields: [{ namespace: 'custom', key: 'fiber', type: 'multi_line_text_field', value: '100 % Leinen' }],
    });
    // Always sent, so an emptied value is cleared in Shopify too.
    expect(input.variants[1]?.inventoryItem).toEqual({
      tracked: true,
      requiresShipping: true,
      harmonizedSystemCode: null,
      countryCodeOfOrigin: null,
      measurement: { weight: { value: 0, unit: 'GRAMS' } },
    });
  });

  it('ändert bei verknüpften Produkten weder Handle noch Status und nutzt die IDs', () => {
    const { input } = buildProductSet(
      product({
        shopifyProductId: 'gid://shopify/Product/1',
        variants: [{ ...product().variants[0]!, shopifyVariantId: 'gid://shopify/ProductVariant/1' }],
      }),
      manufacturer,
    );
    expect(input.id).toBe('gid://shopify/Product/1');
    expect(input.handle).toBeUndefined();
    expect(input.status).toBeUndefined();
    expect(input.variants[0]?.id).toBe('gid://shopify/ProductVariant/1');
  });

  it('archiviert archivierte Produkte statt sie zu löschen', () => {
    expect(buildProductSet(product({ archived: true, shopifyProductId: 'gid://shopify/Product/1' }), manufacturer).input.status).toBe('ARCHIVED');
  });

  it('nutzt die Standardvariante ohne Farbe und Größe', () => {
    const { input } = buildProductSet(
      product({ variants: [{ ...product().variants[0]!, colorName: null, size: null }] }),
      manufacturer,
    );
    expect(input.productOptions).toEqual([{ name: 'Title', values: [{ name: 'Default Title' }] }]);
    expect(input.variants[0]?.optionValues).toEqual([{ optionName: 'Title', name: 'Default Title' }]);
  });

  it('lehnt Varianten ohne Preis und Produkte ohne Varianten ab', () => {
    expect(() =>
      buildProductSet(product({ variants: [{ ...product().variants[0]!, priceGross: null }] }), manufacturer),
    ).toThrow(ProductPushError);
    expect(() => buildProductSet(product({ variants: [] }), manufacturer)).toThrow(ProductPushError);
  });

  it('lässt die Marke in Shopify stehen, wenn Herstellerangaben fehlen', () => {
    const { input } = buildProductSet(product(), null);
    expect(input.vendor).toBeUndefined();
    expect(diffProductSet(input, { ...input, vendor: 'Alt' }).changes).toEqual([]);
  });

  it('warnt bei fehlender Faser, fehlendem Hersteller und je Variante unterschiedlicher Faser', () => {
    const { warnings } = buildProductSet(
      product({ variants: [{ ...product().variants[0]!, fiber: 'Leinen' }, { ...product().variants[1]!, fiber: 'Baumwolle' }] }),
      null,
    );
    expect(warnings).toEqual([
      'Herstellerangaben fehlen (Einstellungen → Hersteller).',
      'Faser je Variante unterschiedlich – nur an den Varianten gesetzt.',
    ]);
  });
});

describe('buildProductSet – Kategorie', () => {
  it('schickt die Shopify-Kategorie nur, wenn sie gesetzt ist', () => {
    expect(buildProductSet(product(), manufacturer).input.category).toBeUndefined();
    expect(
      buildProductSet(product({ shopifyCategoryId: 'gid://shopify/TaxonomyCategory/hg-15-3-3' }), manufacturer).input.category,
    ).toBe('gid://shopify/TaxonomyCategory/hg-15-3-3');
  });
});

describe('diffProductSet', () => {
  const desired = (): ProductSetInput => buildProductSet(product(), manufacturer).input;

  it('meldet für ein neues Produkt alles als neu', () => {
    const diff = diffProductSet(desired(), null);
    expect(diff.removedVariants).toEqual([]);
    expect(diff.changes).toContainEqual({ field: 'Titel', from: null, to: 'Leinenkissen' });
    expect(diff.changes).toContainEqual({ field: 'ROS-KIS-0012-SAN-5050 · Preis', from: null, to: '44.90' });
  });

  it('meldet nichts, wenn Shopify übereinstimmt', () => {
    expect(diffProductSet(desired(), desired())).toEqual({ changes: [], removedVariants: [] });
  });

  it('zeigt geänderte Felder mit altem Wert und Varianten, die Shopify verliert', () => {
    const current = desired();
    current.title = 'Leinen-Kissen';
    current.variants = [
      { ...current.variants[0]!, price: '34.90' },
      { ...current.variants[1]! },
      { sku: 'FREMD-1', price: '1.00', taxable: true, optionValues: [], inventoryItem: { tracked: true, requiresShipping: true, harmonizedSystemCode: null, countryCodeOfOrigin: null, measurement: { weight: { value: 0, unit: 'GRAMS' } } }, metafields: [] },
    ];
    expect(diffProductSet(desired(), current)).toEqual({
      changes: [
        { field: 'Titel', from: 'Leinen-Kissen', to: 'Leinenkissen' },
        { field: 'ROS-KIS-0012-SAN-4545 · Preis', from: '34.90', to: '39.90' },
      ],
      removedVariants: ['FREMD-1'],
    });
  });

  it('ordnet Varianten über die Shopify-ID zu, wenn sich die SKU geändert hat (G37)', () => {
    const want = desired();
    want.variants = want.variants.map((v, i) => ({ ...v, id: `gid://shopify/ProductVariant/${i + 1}` }));
    const current = {
      ...want,
      variants: want.variants.map((v) => ({ ...v, sku: v.sku.replace('-KIS-', '-ALT-') })),
    };
    expect(diffProductSet(want, current)).toEqual({
      changes: [
        { field: 'ROS-KIS-0012-SAN-4545 · SKU', from: 'ROS-ALT-0012-SAN-4545', to: 'ROS-KIS-0012-SAN-4545' },
        { field: 'ROS-KIS-0012-SAN-5050 · SKU', from: 'ROS-ALT-0012-SAN-5050', to: 'ROS-KIS-0012-SAN-5050' },
      ],
      removedVariants: [],
    });
  });

  it('zeigt eine neue Größe als Änderung derselben Variante (G43)', () => {
    const build = (size: string, sku: string) =>
      buildProductSet(
        product({ variants: product().variants.slice(0, 1).map((v) => ({ ...v, size, sku, shopifyVariantId: 'gid://shopify/ProductVariant/1' })) }),
        manufacturer,
      ).input;
    const diff = diffProductSet(build('43×43', 'ROS-KIS-0012-SAN-4343'), build('45×45', 'ROS-KIS-0012-SAN-4545'));
    expect(diff.removedVariants).toEqual([]);
    expect(diff.changes.map((c) => c.field)).toEqual([
      'ROS-KIS-0012-SAN-4343 · SKU',
      'Optionen',
      'ROS-KIS-0012-SAN-4343 · Optionen',
    ]);
  });

  it('zeigt Gewicht und Kategorie im Vergleich', () => {
    const want = buildProductSet(product({ shopifyCategoryId: 'gid://shopify/TaxonomyCategory/hg-1' }), manufacturer).input;
    const { changes } = diffProductSet(want, { ...desired(), category: undefined });
    expect(changes).toContainEqual({ field: 'Shopify-Kategorie', from: null, to: 'gid://shopify/TaxonomyCategory/hg-1' });
    expect(diffProductSet(want, want).changes).toEqual([]);
    expect(diffProductSet(desired(), null).changes).toContainEqual({ field: 'ROS-KIS-0012-SAN-4545 · Gewicht', from: null, to: '850 g' });
  });

  it('ignoriert den Status bei verknüpften Produkten', () => {
    const current = desired();
    const linked = { ...desired(), status: undefined };
    current.status = 'ACTIVE';
    expect(diffProductSet(linked, current).changes).toEqual([]);
  });
});

describe('keepShopMetafields (G42)', () => {
  const regularPrice = { namespace: 'custom', key: 'regular_price', type: 'money', value: '{"amount":"12.90","currency_code":"EUR"}' };
  const linked = (): ProductSetInput => {
    const input = buildProductSet(product({ shopifyProductId: 'gid://shopify/Product/1' }), manufacturer).input;
    input.variants = input.variants.map((v, i) => ({ ...v, id: `gid://shopify/ProductVariant/${i + 1}` }));
    return input;
  };

  it('schickt Metafelder aus Shopify mit, die das Dashboard nicht setzt', () => {
    const current = linked();
    current.metafields = [...current.metafields, regularPrice];
    const kept = keepShopMetafields(linked(), current);
    expect(kept.metafields).toContainEqual(regularPrice);
    expect(kept.metafields).toHaveLength(current.metafields.length);
  });

  it('behält fremde Metafelder auch an der Variante, zugeordnet über die Shopify-ID', () => {
    const badge = { namespace: 'custom', key: 'badge', type: 'single_line_text_field', value: 'Neu' };
    const current = linked();
    current.variants[1] = { ...current.variants[1]!, sku: 'ALT', metafields: [badge] };
    const kept = keepShopMetafields(linked(), current);
    expect(kept.variants[0]!.metafields).not.toContainEqual(badge);
    expect(kept.variants[1]!.metafields).toContainEqual(badge);
  });

  it('übernimmt keine alten Werte für Felder, die das Dashboard setzt oder geleert hat', () => {
    const current = linked();
    current.metafields = [
      { namespace: 'custom', key: 'care_instructions', type: 'multi_line_text_field', value: 'alt' },
      { namespace: 'custom', key: 'safety_information', type: 'multi_line_text_field', value: 'alt' },
    ];
    const kept = keepShopMetafields(linked(), current);
    expect(kept.metafields).toContainEqual(expect.objectContaining({ key: 'care_instructions', value: '40 °C' }));
    expect(kept.metafields.map((m) => m.key)).not.toContain('safety_information');
  });

  it('ändert nichts ohne Shopify-Produkt', () => {
    expect(keepShopMetafields(linked(), null)).toEqual(linked());
  });
});

describe('productHandle', () => {
  it('bildet einen stabilen Handle aus Name und Produktnummer', () => {
    expect(productHandle('Leinenkissen Sand', 12)).toBe('leinenkissen-sand-0012');
    expect(productHandle('Größe & Grün – Überwurf', 3)).toBe('groesse-gruen-ueberwurf-0003');
  });
});
