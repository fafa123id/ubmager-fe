<script setup>
const props = defineProps({
  options: { type: Array, required: true },
  modelValue: { type: [String, Number, null], default: null },
  size: { type: String, default: "md" },
});
const emit = defineEmits(["update:modelValue"]);

const track = ref(null);
const pill = reactive({ left: 0, width: 0, ready: false });

const measure = () => {
  const el = track.value?.querySelector("[aria-selected='true']");
  if (!el) return;
  pill.left = el.offsetLeft;
  pill.width = el.offsetWidth;
  pill.ready = true;
  const scroller = track.value;
  const target = el.offsetLeft - scroller.clientWidth / 2 + el.offsetWidth / 2;
  scroller.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
};

const select = (value) => emit("update:modelValue", value);

watch(
  () => [props.modelValue, props.options.length],
  () => nextTick(measure)
);

onMounted(() => {
  nextTick(measure);
  document.fonts?.ready.then(measure);
  window.addEventListener("resize", measure);
});
onBeforeUnmount(() => window.removeEventListener("resize", measure));
</script>

<template>
  <div
    ref="track"
    role="tablist"
    class="hide-scrollbar relative flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/[0.08]"
  >
    <span
      class="pointer-events-none absolute inset-y-1 rounded-xl bg-gradient-to-br from-sky-500/25 to-indigo-600/25 ring-1 ring-white/15 transition-[left,width,opacity] duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
      :style="{ left: `${pill.left}px`, width: `${pill.width}px`, opacity: pill.ready ? 1 : 0 }"
    ></span>
    <button
      v-for="opt in options"
      :key="String(opt.value)"
      type="button"
      role="tab"
      :aria-selected="opt.value === modelValue"
      @click="select(opt.value)"
      class="relative z-10 flex flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-xl font-medium transition-colors duration-300"
      :class="[
        size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
        opt.value === modelValue ? 'text-white' : 'text-slate-400 hover:text-slate-200',
      ]"
    >
      {{ opt.label }}
      <span
        v-if="opt.count !== undefined && opt.count !== null"
        class="rounded-full px-1.5 text-[10px] font-bold tabular-nums transition-colors"
        :class="opt.value === modelValue ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-400'"
      >
        {{ opt.count }}
      </span>
    </button>
  </div>
</template>
