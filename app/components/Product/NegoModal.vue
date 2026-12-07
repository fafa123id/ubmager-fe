<script setup>
const props = defineProps({
  product: { type: Object, default: null },
  isOpen: { type: Boolean, default: false },
});
const emit = defineEmits(["close", "submitted"]);

const { requestNego } = useNego();
const { formatPrice, apiError } = useFormat();

const offer = ref(null);
const submitting = ref(false);
const errorMessage = ref(null);

const price = computed(() => Number(props.product?.price || 0));
const discount = computed(() => {
  if (!offer.value || !price.value) return 0;
  return Math.round(((price.value - offer.value) / price.value) * 100);
});
const suggestions = computed(() =>
  [5, 10, 15].map((pct) => Math.round((price.value * (100 - pct)) / 100 / 500) * 500).filter((v) => v > 0)
);

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      offer.value = null;
      errorMessage.value = null;
    }
  }
);

const close = () => emit("close");

const submit = async () => {
  const value = Number(offer.value);
  if (!value || value <= 0) {
    errorMessage.value = "Masukkan harga penawaran.";
    return;
  }
  if (value >= price.value) {
    errorMessage.value = "Harga penawaran harus lebih rendah dari harga produk.";
    return;
  }
  submitting.value = true;
  errorMessage.value = null;
  try {
    await requestNego(props.product.id, value);
    useSwal().showSuccess("Penawaran terkirim. Tunggu respon penjual ya.");
    emit("submitted");
    close();
  } catch (err) {
    errorMessage.value = apiError(err, "Gagal mengirim penawaran");
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <MyModal id="product-nego-modal" :show="isOpen" @close="close" maxWidth="lg">
    <div class="rounded-2xl text-slate-200">
      <div class="border-b border-white/10 bg-slate-800/80 px-6 py-4 backdrop-blur">
        <h2 class="text-xl font-bold text-slate-100">Ajukan Nego</h2>
        <p class="text-sm text-slate-400">Penjual bisa menerima atau menolak penawaranmu.</p>
      </div>

      <div class="space-y-5 p-6">
        <div class="rounded-xl border border-white/10 bg-white/5 p-4">
          <p class="text-sm text-slate-400">Produk</p>
          <p class="font-semibold text-slate-100">{{ product?.name }}</p>
          <p class="mt-1 text-sm text-slate-400">Harga normal: {{ formatPrice(price) }}</p>
        </div>

        <div>
          <label for="nego-offer" class="mb-2 block text-sm font-semibold text-slate-400">Harga penawaran</label>
          <div class="flex items-center rounded-lg border border-white/10 bg-slate-700/50 focus-within:border-sky-400/50 focus-within:ring-2 focus-within:ring-sky-400/20">
            <span class="pl-3 text-sm text-slate-400">Rp</span>
            <input
              id="nego-offer"
              v-model.number="offer"
              type="number"
              min="1"
              :max="price - 1"
              placeholder="0"
              class="w-full bg-transparent px-3 py-2.5 text-slate-100 focus:outline-none"
            />
          </div>
          <div class="mt-3 flex flex-wrap gap-2">
            <button
              v-for="s in suggestions"
              :key="s"
              type="button"
              @click="offer = s"
              class="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-sky-400/40 hover:bg-sky-500/10 hover:text-sky-300"
            >
              {{ formatPrice(s) }}
            </button>
          </div>
          <p v-if="discount > 0" class="mt-3 text-sm text-emerald-300">Hemat {{ discount }}% dari harga normal</p>
        </div>

        <div v-if="errorMessage" class="rounded-lg border border-red-500/30 bg-red-500/10 p-3">
          <p class="text-sm text-red-300">{{ errorMessage }}</p>
        </div>
      </div>

      <div class="flex gap-3 border-t border-white/10 bg-slate-800/80 px-6 py-4 backdrop-blur">
        <button
          @click="close"
          class="flex-1 rounded-lg border border-white/10 bg-slate-700 py-3 font-semibold text-slate-200 transition-colors hover:bg-slate-600"
        >
          Batal
        </button>
        <button
          @click="submit"
          :disabled="submitting || !offer"
          class="flex-1 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-600 py-3 font-semibold text-white transition-all hover:from-sky-600 hover:to-indigo-700 disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-500"
        >
          {{ submitting ? "Mengirim..." : "Kirim Penawaran" }}
        </button>
      </div>
    </div>
  </MyModal>
</template>
