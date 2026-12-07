<script setup>
definePageMeta({
  middleware: "auth",
});

const route = useRoute();
const { getTransaction } = useCart();
const { formatPrice, formatDate, apiError } = useFormat();
const { paymentLabel } = usePaymentMethods();

const transaction = ref(null);
const loading = ref(true);
const cancelling = ref(false);

const transactionStatus = {
  pending: { label: "Menunggu Pembayaran", classes: "bg-amber-500/20 text-amber-300 ring-amber-500/30" },
  success: { label: "Dibayar", classes: "bg-emerald-500/20 text-emerald-300 ring-emerald-500/30" },
  challenge: { label: "Ditinjau", classes: "bg-sky-500/20 text-sky-300 ring-sky-500/30" },
  cancelled: { label: "Dibatalkan", classes: "bg-red-500/20 text-red-300 ring-red-500/30" },
};

const orderStatus = {
  pending: { label: "Belum Dibayar", classes: "bg-amber-500/20 text-amber-300 ring-amber-500/30" },
  processing: { label: "Diproses", classes: "bg-blue-500/20 text-blue-300 ring-blue-500/30" },
  processed: { label: "Dikirim", classes: "bg-sky-500/20 text-sky-300 ring-sky-500/30" },
  finished: { label: "Selesai", classes: "bg-emerald-500/20 text-emerald-300 ring-emerald-500/30" },
  cancelled: { label: "Dibatalkan", classes: "bg-red-500/20 text-red-300 ring-red-500/30" },
  pending_review: { label: "Ditinjau", classes: "bg-sky-500/20 text-sky-300 ring-sky-500/30" },
};

const subtotal = computed(() =>
  (transaction.value?.orders || []).reduce((sum, o) => sum + Number(o.total_price), 0)
);
const fees = computed(() => Number(transaction.value?.total_price || 0) - subtotal.value);

const load = async () => {
  loading.value = true;
  try {
    transaction.value = await getTransaction(route.params.receipt);
  } catch (err) {
    useSwal().showError(apiError(err, "Transaksi tidak ditemukan"));
    navigateTo("/history", { replace: true });
  } finally {
    loading.value = false;
  }
};

const pay = () => {
  if (transaction.value?.link_payment) {
    window.location.href = transaction.value.link_payment;
  }
};

const cancel = async () => {
  const confirm = await useSwal().confirmAction(
    "Batalkan transaksi?",
    transaction.value.from_cart
      ? "Semua pesanan dibatalkan dan produknya dikembalikan ke keranjang."
      : "Semua pesanan di transaksi ini akan dibatalkan."
  );
  if (!confirm.isConfirmed) return;
  cancelling.value = true;
  try {
    await useOrder().cancelOrder(transaction.value.transaction_id);
    useSwal().showSuccess("Transaksi dibatalkan");
    await load();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal membatalkan transaksi"));
  } finally {
    cancelling.value = false;
  }
};

const downloadReceipt = async () => {
  const url = await useOrder().downloadReceipt(transaction.value.receipt);
  window.open(url, "_blank");
};

const copyReceipt = () => {
  navigator.clipboard.writeText(transaction.value.receipt);
  useSwal().showSuccess("Nomor transaksi disalin");
};

onMounted(load);
</script>

<template>
  <div class="relative min-h-dvh overflow-hidden text-slate-100">
    <PageBackground />

    <section class="relative mx-auto max-w-4xl px-4 pt-6 sm:px-6 lg:px-8">
      <NuxtLink
        to="/history"
        class="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition-all hover:border-white/25 hover:bg-white/10"
      >
        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
        Pesanan Saya
      </NuxtLink>
    </section>

    <section class="relative mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div v-if="loading" class="space-y-4">
        <div class="h-32 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60"></div>
        <div class="h-64 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60"></div>
      </div>

      <template v-else-if="transaction">
        <div class="rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl">
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p class="text-xs uppercase tracking-wide text-slate-500">Nomor Transaksi</p>
              <button @click="copyReceipt" class="mt-1 font-mono text-lg font-semibold text-slate-100 hover:text-sky-300">
                {{ transaction.receipt }}
              </button>
              <p class="mt-1 text-sm text-slate-400">{{ formatDate(transaction.created_at) }}</p>
            </div>
            <StatusBadge
              :label="transactionStatus[transaction.status]?.label || transaction.status"
              :classes="transactionStatus[transaction.status]?.classes"
            />
          </div>
          <div class="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div class="rounded-xl border border-white/10 bg-white/5 p-3">
              <p class="text-slate-400">Metode Pembayaran</p>
              <p class="font-semibold text-slate-200">{{ paymentLabel(transaction.payment_method) }}</p>
            </div>
            <div class="rounded-xl border border-white/10 bg-white/5 p-3">
              <p class="text-slate-400">Jumlah Pesanan</p>
              <p class="font-semibold text-slate-200">{{ transaction.orders.length }} produk</p>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl">
          <h2 class="border-b border-white/10 px-6 py-4 text-lg font-semibold">Pesanan</h2>
          <NuxtLink
            v-for="order in transaction.orders"
            :key="order.id"
            :to="`/order/${order.id}`"
            class="flex items-center gap-4 border-b border-white/5 px-6 py-4 transition last:border-b-0 hover:bg-white/5"
          >
            <img
              v-if="order.product_image"
              :src="order.product_image"
              :alt="order.product_name"
              class="h-16 w-16 flex-shrink-0 rounded-xl object-cover ring-1 ring-white/10"
            />
            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold text-slate-100">{{ order.product_name }}</p>
              <p class="text-sm text-slate-400">{{ order.quantity }} × {{ formatPrice(order.price) }}</p>
            </div>
            <div class="flex flex-col items-end gap-1">
              <span class="font-semibold text-slate-200">{{ formatPrice(order.total_price) }}</span>
              <StatusBadge
                :label="orderStatus[order.status]?.label || order.status"
                :classes="orderStatus[order.status]?.classes"
              />
            </div>
          </NuxtLink>

          <div class="space-y-2 border-t border-white/10 px-6 py-4 text-sm">
            <div class="flex justify-between text-slate-300">
              <span>Subtotal</span>
              <span class="font-semibold">{{ formatPrice(subtotal) }}</span>
            </div>
            <div class="flex justify-between text-slate-300">
              <span>Biaya aplikasi & lainnya</span>
              <span class="font-semibold">{{ formatPrice(fees) }}</span>
            </div>
            <div class="flex justify-between pt-2">
              <span class="font-semibold text-slate-200">Total Pembayaran</span>
              <span class="bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-2xl font-bold text-transparent">
                {{ formatPrice(transaction.total_price) }}
              </span>
            </div>
          </div>
        </div>

        <button
          v-if="transaction.status === 'success'"
          @click="downloadReceipt"
          class="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-white/25 hover:bg-white/10"
        >
          Unduh Bukti Pembayaran (PDF)
        </button>

        <div v-if="transaction.status === 'pending'" class="flex flex-col gap-3 sm:flex-row">
          <button
            v-if="transaction.link_payment"
            @click="pay"
            class="flex-1 rounded-lg bg-gradient-to-r from-sky-500/90 to-indigo-600/90 px-4 py-3 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:from-sky-500 hover:to-indigo-600"
          >
            Bayar Sekarang
          </button>
          <button
            @click="cancel"
            :disabled="cancelling"
            class="flex-1 rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
          >
            Batalkan Transaksi
          </button>
        </div>
      </template>
    </section>
  </div>
</template>
