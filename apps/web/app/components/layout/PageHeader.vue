<script setup lang="ts">
defineProps<{
  title: string;
  /** Optional subtitle. */
  subtitle?: string;
}>();
</script>

<template>
  <header
    class="flex flex-wrap items-end justify-between gap-3 border-b border-leinen-200/70 px-6 py-4 dark:border-leinen-800"
  >
    <div class="min-w-0">
      <h1 class="text-lg font-semibold tracking-tight">{{ title }}</h1>
      <p v-if="subtitle" class="mt-0.5 text-sm text-leinen-500 dark:text-leinen-400">
        {{ subtitle }}
      </p>
    </div>
    <div class="flex items-center gap-2">
      <slot name="actions" />
    </div>
  </header>
</template>
