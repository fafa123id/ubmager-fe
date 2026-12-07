<script setup>
defineProps({
  label: { type: String, required: true },
  classes: { type: String, default: "bg-slate-500/20 text-slate-300 ring-slate-500/30" },
});
</script>

<template>
  <span
    class="inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ring-1 whitespace-nowrap"
    :class="classes"
  >
    {{ label }}
  </span>
</template>
