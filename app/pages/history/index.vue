<script setup>
definePageMeta({
  middleware: "auth",
});

const { orders: transactions, loading, pagination, getOrderHistory } = useOrderHistory();
const { finishOrder } = useOrder();
const { formatPrice, formatDate, apiError } = useFormat();
const { paymentLabel } = usePaymentMethods();

const statusFilter = ref(null);
const currentPage = ref(1);
const perPage = 5;
const busyOrder = ref(null);
const listVersion = ref(0);

const filters = [
  { value: null, label: "Semua" },
  { value: "pending", label: "Belum dibayar" },
  { value: "processing", label: "Dikemas" },
  { value: "processed", label: "Dikirim" },
  { value: "finished", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

const orderStatus = {
  pending: { label: "Belum dibayar", classes: "bg-amber-500/15 text-amber-300 ring-amber-400/30" },
  processing: { label: "Dikemas penjual", classes: "bg-blue-500/15 text-blue-300 ring-blue-400/30" },
  pending_review: { label: "Ditinjau", classes: "bg-sky-500/15 text-sky-300 ring-sky-400/30" },
  processed: { label: "Dikirim", classes: "bg-sky-500/15 text-sky-300 ring-sky-400/30" },
  finished: { label: "Selesai", classes: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30" },
  cancelled: { label: "Dibatalkan", classes: "bg-red-500/15 text-red-300 ring-red-400/30" },
};

const transactionState = (trx) => {
  if (trx.status === "cancelled") return { label: "Dibatalkan", tone: "text-red-300" };
  if (trx.status === "pending") return { label: "Menunggu pembayaran", tone: "text-amber-300" };
  const statuses = trx.orders.map((o) => o.status);
  if (statuses.every((s) => s === "finished")) return { label: "Selesai", tone: "text-emerald-300" };
  if (statuses.includes("processed")) return { label: "Sebagian dikirim", tone: "text-sky-300" };
  return { label: "Dikemas penjual", tone: "text-blue-300" };
};

const sellerGroups = (trx) => {
  const groups = new Map();
  for (const order of trx.orders) {
    const seller = order.product?.user;
    const key = seller?.id ?? "unknown";
    if (!groups.has(key)) groups.set(key, { seller, orders: [] });
    groups.get(key).orders.push(order);
  }
  return [...groups.values()];
};

const itemCount = (trx) => trx.orders.reduce((sum, o) => sum + Number(o.quantity), 0);
const unitPrice = (order) =>
  order.unit_price != null
    ? Number(order.unit_price)
    : order.quantity
      ? Number(order.total_price) / Number(order.quantity)
      : 0;

const fetchOrders = async () => {
  try {
    if (useAuth().user.value === null) return;
    await getOrderHistory(statusFilter.value, currentPage.value, perPage);
    listVersion.value++;
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memuat pesanan"));
  }
};

watch(statusFilter, () => {
  currentPage.value = 1;
  fetchOrders();
});

const goToPage = (page) => {
  currentPage.value = page;
  fetchOrders();
  window.scrollTo({ top: 0, behavior: "smooth" });
};

const pay = (trx) => {
  if (trx.link_payment) {
    window.location.href = trx.link_payment;
  } else {
    useSwal().showError("Link pembayaran tidak tersedia");
  }
};

const confirmReceived = async (order) => {
  const confirmation = await useSwal().confirmAction(
    "Pesanan sudah diterima?",
    `${order.product_name || order.product?.name} akan ditandai selesai dan tidak bisa diubah lagi.`,
    "question"
  );
  if (!confirmation.isConfirmed) return;
  busyOrder.value = order.id;
  try {
    await finishOrder(order.id);
    await fetchOrders();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal menyelesaikan pesanan"));
  } finally {
    busyOrder.value = null;
  }
};

const showRatingModal = ref(false);
const ratingOrderId = ref(null);
const ratingProductName = ref("");
const openRating = (order) => {
  ratingOrderId.value = order.id;
  ratingProductName.value = order.product_name || order.product?.name || "";
  showRatingModal.value = true;
};

onMounted(async () => {
  while (useLoading().loadingState.value === true) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  fetchOrders();
});
</script>

<template>
  <div class="relative min-h-dvh overflow-hidden text-slate-100">
    <PageBackground />

    <UserRatingModal
      :show="showRatingModal"
      :productId="ratingOrderId"
      :productName="ratingProductName"
      @close="showRatingModal = false"
      @success="
        showRatingModal = false;
        fetchOrders();
      "
    />

    <section class="relative mx-auto max-w-4xl px-4 pt-10 sm:px-6 lg:px-8">
      <div class="reveal">
        <h1 class="text-4xl font-extrabold sm:text-5xl">Pesanan saya</h1>
        <p class="mt-2 text-slate-400">Satu kartu untuk setiap pembayaran, berisi semua produk yang kamu checkout bersamaan.</p>
      </div>
      <div class="reveal mt-6" data-delay="80">
        <SegmentedTabs v-model="statusFilter" :options="filters" />
      </div>
    </section>

    <section class="relative mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div v-if="loading && !transactions.length" class="space-y-4">
        <div v-for="i in 3" :key="i" class="h-56 animate-pulse rounded-[22px] border border-white/[0.08] bg-slate-900/60"></div>
      </div>

      <EmptyState
        v-else-if="!transactions.length"
        :title="statusFilter ? 'Tidak ada pesanan dengan status ini' : 'Belum ada pesanan'"
        description="Pesanan yang kamu bayar akan muncul di sini."
        action-label="Cari produk"
        action-to="/produk"
      />

      <div
        v-else
        :key="`orders-${listVersion}`"
        v-stagger="listVersion > 1 ? 'quick' : 'full'"
        class="space-y-5 transition-opacity duration-200"
        :class="loading ? 'pointer-events-none opacity-60' : ''"
      >
        <article
          v-for="trx in transactions"
          :key="trx.id"
          class="overflow-hidden rounded-[22px] border border-white/[0.08] bg-slate-900/60 backdrop-blur-xl transition-colors duration-300 hover:border-white/15"
        >
          <header class="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-slate-100">{{ formatDate(trx.created_at) }}</p>
              <p class="truncate text-xs text-slate-500">{{ trx.receipt }}</p>
            </div>
            <span class="text-sm font-semibold" :class="transactionState(trx).tone">{{ transactionState(trx).label }}</span>
          </header>

          <div class="divide-y divide-white/[0.06]">
            <div v-for="group in sellerGroups(trx)" :key="group.seller?.id ?? 'x'" class="px-5 py-4">
              <NuxtLink
                :to="group.seller?.id ? `/penjual/${group.seller.id}` : '/produk'"
                class="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition-colors hover:text-white"
              >
                <span class="grid h-5 w-5 place-items-center rounded-md bg-white/10 text-[10px] text-slate-200">
                  {{ (group.seller?.name || "?").charAt(0).toUpperCase() }}
                </span>
                {{ group.seller?.name || "Penjual" }}
              </NuxtLink>

              <div class="space-y-4">
                <div v-for="order in group.orders" :key="order.id" class="flex gap-4">
                  <NuxtLink :to="`/order/${order.id}`" class="flex-shrink-0">
                    <img
                      :src="order.product?.image1"
                      :alt="order.product_name || order.product?.name"
                      class="h-[72px] w-[72px] rounded-2xl object-cover ring-1 ring-white/10 transition-[scale] duration-500 hover:scale-105"
                    />
                  </NuxtLink>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-start justify-between gap-3">
                      <NuxtLink :to="`/order/${order.id}`" class="min-w-0">
                        <p class="truncate font-semibold text-slate-100 hover:text-sky-300">{{ order.product_name || order.product?.name }}</p>
                        <p class="text-sm text-slate-400">{{ order.quantity }} × {{ formatPrice(unitPrice(order)) }}</p>
                      </NuxtLink>
                      <span class="tabular-price whitespace-nowrap text-sm font-semibold text-slate-200">{{ formatPrice(order.total_price) }}</span>
                    </div>
                    <div class="mt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge
                        v-if="trx.status !== 'pending' && trx.status !== 'cancelled'"
                        :label="orderStatus[order.status]?.label || order.status"
                        :classes="orderStatus[order.status]?.classes"
                      />
                      <button
                        v-if="order.status === 'processed'"
                        @click="confirmReceived(order)"
                        :disabled="busyOrder === order.id"
                        class="rounded-lg bg-emerald-500/90 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
                      >
                        Pesanan diterima
                      </button>
                      <button
                        v-if="order.status === 'finished' && !order.is_rated"
                        @click="openRating(order)"
                        class="rounded-lg bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30 transition-colors hover:bg-amber-400/25"
                      >
                        Beri ulasan
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <footer class="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] bg-white/[0.02] px-5 py-4">
            <div>
              <p class="text-xs text-slate-400">Total pembayaran</p>
              <p class="tabular-price text-2xl font-extrabold text-white">{{ formatPrice(trx.total_price) }}</p>
              <p class="text-xs text-slate-500">{{ itemCount(trx) }} barang, dibayar via {{ paymentLabel(trx.payment_method) }}</p>
            </div>
            <div class="flex gap-2">
              <NuxtLink
                :to="`/transaction/${trx.receipt}`"
                class="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-white/15 transition-colors hover:bg-white/10"
              >
                Detail
              </NuxtLink>
              <button
                v-if="trx.status === 'pending'"
                @click="pay(trx)"
                class="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-sky-100"
              >
                Bayar sekarang
              </button>
            </div>
          </footer>
        </article>
      </div>

      <div v-if="transactions.length && pagination.lastPage > 1" class="mt-8 flex justify-center">
        <Pagination
          :maxPage="pagination.lastPage"
          :initialPage="currentPage"
          :perPage="perPage"
          @page-changed="goToPage"
        />
      </div>
    </section>
  </div>
</template>
