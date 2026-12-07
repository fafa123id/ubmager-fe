<script setup>
const model = defineModel({ type: String, default: null });
const { paymentMethods } = usePaymentMethods();
</script>

<template>
  <div class="space-y-3">
    <h3 class="text-sm font-semibold text-slate-400">Pilih Metode Pembayaran</h3>
    <div class="grid grid-cols-1 gap-2">
      <button
        v-for="method in paymentMethods"
        :key="method.id"
        type="button"
        @click="model = method.value"
        :class="[
          'relative flex items-center gap-3 p-3 rounded-lg border-2 transition-all duration-200',
          model === method.value
            ? 'border-sky-400 bg-sky-400/10'
            : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10',
        ]"
      >
        <div
          :class="[
            'flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors',
            model === method.value ? 'border-sky-400 bg-sky-400' : 'border-white/30',
          ]"
        >
          <svg v-if="model === method.value" class="w-3 h-3 text-slate-900" fill="currentColor" viewBox="0 0 24 24">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
          </svg>
        </div>
        <div class="flex flex-1 items-center gap-2 text-left">
          <span class="text-xl">{{ method.icon }}</span>
          <div>
            <p class="font-semibold text-slate-200">{{ method.label }}</p>
            <p class="text-xs text-slate-400">{{ method.description }}</p>
          </div>
        </div>
      </button>
    </div>
  </div>
</template>
