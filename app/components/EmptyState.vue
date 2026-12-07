<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: "" },
  actionLabel: { type: String, default: "" },
  actionTo: { type: String, default: "" },
});
</script>

<template>
  <div class="reveal rounded-[22px] border border-white/[0.08] bg-slate-900/60 p-12 text-center backdrop-blur-xl">
    <div
      class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500/20 to-indigo-600/20 ring-1 ring-white/10"
    >
      <slot name="icon">
        <svg class="h-7 w-7 text-sky-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V7a2 2 0 00-2-2H6a2 2 0 00-2 2v6m16 0v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
        </svg>
      </slot>
    </div>
    <p class="text-lg font-semibold text-slate-100">{{ title }}</p>
    <p v-if="description" class="mt-1 text-sm text-slate-400">{{ description }}</p>
    <NuxtLink
      v-if="actionLabel && actionTo"
      :to="actionTo"
      class="mt-5 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-sky-500/90 to-indigo-600/90 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:from-sky-500 hover:to-indigo-600"
    >
      {{ actionLabel }}
    </NuxtLink>
  </div>
</template>
