<script setup lang="ts">
import type { List, Product, ShopifyProductPreview } from '~~/shared/types/api';

/**
 * Pushes every active product to Shopify (G36). Runs the existing per-product
 * preview and push one after another, so each call stays short.
 */
const { readError } = useApiError();

type Row = {
  id: string;
  name: string;
  preview: ShopifyProductPreview | null;
  state: 'waiting' | 'checked' | 'pushing' | 'done' | 'failed';
  message: string | null;
};

const open = ref(false);
const rows = ref<Row[]>([]);
const loading = ref(false);
const pushing = ref(false);
const message = ref<string | null>(null);

/** Something to send, and no warning that should be looked at first. */
function pushable(row: Row): boolean {
  const p = row.preview;
  if (p === null || row.state !== 'checked') return false;
  return p.warnings.length === 0 && (p.isNew || p.changes.length > 0 || p.removedVariants.length > 0);
}

const toPush = computed(() => rows.value.filter(pushable));

function stand(row: Row): string {
  if (row.state === 'waiting') return 'wird geprüft …';
  if (row.state === 'pushing') return 'wird übertragen …';
  if (row.state === 'done') return 'übertragen';
  if (row.state === 'failed') return 'Fehler';
  const p = row.preview;
  if (p === null) return '–';
  if (p.isNew) return 'neu (als Entwurf)';
  const n = p.changes.length;
  return n === 0 && p.removedVariants.length === 0 ? 'aktuell' : `${n} ${n === 1 ? 'Änderung' : 'Änderungen'}`;
}

async function start() {
  open.value = true;
  loading.value = true;
  message.value = null;
  rows.value = [];
  try {
    const list = await $fetch<List<Product>>('/api/products', { query: { limit: 500 } });
    rows.value = list.items
      .filter((p) => p.archivedAt === null)
      .map((p) => ({ id: p.id, name: p.name, preview: null, state: 'waiting', message: null }));
    for (const row of rows.value) {
      try {
        row.preview = await $fetch<ShopifyProductPreview>(`/api/products/${row.id}/shopify`);
        row.state = 'checked';
      } catch (err) {
        row.state = 'failed';
        row.message = readError(err).message;
      }
    }
  } catch (err) {
    message.value = readError(err).message;
  } finally {
    loading.value = false;
  }
}

async function pushAll() {
  pushing.value = true;
  for (const row of toPush.value) {
    row.state = 'pushing';
    try {
      await $fetch(`/api/products/${row.id}/shopify`, { method: 'POST' });
      row.state = 'done';
    } catch (err) {
      row.state = 'failed';
      row.message = readError(err).message;
    }
  }
  pushing.value = false;
}
</script>

<template>
  <UButton
    icon="i-lucide-upload-cloud"
    size="sm"
    color="neutral"
    variant="outline"
    class="rounded-[8px]"
    @click="start"
  >
    Alle nach Shopify übertragen
  </UButton>

  <UModal v-model:open="open" title="Alle nach Shopify übertragen" :dismissible="!pushing">
    <template #body>
      <div class="space-y-4">
        <UAlert v-if="message" color="error" variant="subtle" class="rounded-[12px]" :description="message" />
        <p class="text-sm text-leinen-500">
          Übertragen werden neue und geänderte Produkte. Produkte mit Warnung bitte einzeln auf ihrer Seite prüfen;
          sie werden hier übersprungen.
        </p>

        <div class="max-h-96 overflow-y-auto">
          <table class="ros-tabelle w-full text-sm">
            <thead class="text-left text-xs font-medium uppercase tracking-wide text-leinen-500">
              <tr>
                <th class="px-2">Produkt</th>
                <th class="px-2">Stand</th>
                <th class="px-2">Hinweis</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.id">
                <td class="px-2">
                  <NuxtLink :to="`/produkte/${row.id}`" class="hover:text-ros-600" @click="open = false">
                    {{ row.name }}
                  </NuxtLink>
                </td>
                <td class="px-2 whitespace-nowrap" :class="{ 'text-leinen-500': row.state === 'waiting' }">
                  <UIcon v-if="row.state === 'done'" name="i-lucide-check" class="mr-1 text-success" />
                  {{ stand(row) }}
                </td>
                <td class="px-2 text-xs">
                  <span v-if="row.message" class="text-error">{{ row.message }}</span>
                  <template v-else-if="row.preview">
                    <span v-if="row.preview.removedVariants.length > 0" class="block text-error">
                      Entfernt in Shopify: {{ row.preview.removedVariants.join(', ') }}
                    </span>
                    <span v-if="row.preview.warnings.length > 0" class="block text-warning">
                      Übersprungen: {{ row.preview.warnings.join(' ') }}
                    </span>
                  </template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2">
          <UButton color="neutral" variant="ghost" class="rounded-[8px]" :disabled="pushing" @click="open = false">
            Schließen
          </UButton>
          <UButton
            :loading="loading || pushing"
            :disabled="loading || toPush.length === 0"
            class="rounded-[8px]"
            @click="pushAll"
          >
            {{ toPush.length === 1 ? '1 Produkt übertragen' : `${toPush.length} Produkte übertragen` }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
