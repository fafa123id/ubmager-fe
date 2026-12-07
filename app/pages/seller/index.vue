<script setup>
definePageMeta({
  middleware: ["auth", "seller"],
});

const route = useRoute();
const router = useRouter();
const { myProducts, deleteProduct, updateProduct, incomingOrders, processOrder } = useSeller();
const { sellerNegos, acceptNego, declineNego, statusMap: negoStatus } = useNego();
const { formatPrice, formatDate, apiError } = useFormat();
const { paymentLabel } = usePaymentMethods();

const tabs = [
  { value: "produk", label: "Produk" },
  { value: "pesanan", label: "Pesanan" },
  { value: "nego", label: "Nego" },
];
const activeTab = computed(() => (tabs.some((t) => t.value === route.query.tab) ? route.query.tab : "produk"));
const setTab = (tab) => router.replace({ query: { tab } });

const products = ref([]);
const orders = ref([]);
const negos = ref([]);
const loading = reactive({ products: true, orders: true, negos: true });
const busyKey = ref(null);

const productQuery = ref("");
const orderFilter = ref(null);
const negoFilter = ref("pending");

const showForm = ref(false);
const editingProduct = ref(null);

const orderStatus = {
  pending: { label: "Belum Dibayar", classes: "bg-amber-500/20 text-amber-300 ring-amber-500/30" },
  processing: { label: "Perlu Diproses", classes: "bg-blue-500/20 text-blue-300 ring-blue-500/30" },
  pending_review: { label: "Ditinjau", classes: "bg-sky-500/20 text-sky-300 ring-sky-500/30" },
  processed: { label: "Dikirim", classes: "bg-sky-500/20 text-sky-300 ring-sky-500/30" },
  finished: { label: "Selesai", classes: "bg-emerald-500/20 text-emerald-300 ring-emerald-500/30" },
  cancelled: { label: "Dibatalkan", classes: "bg-red-500/20 text-red-300 ring-red-500/30" },
};
const orderFilters = [
  { value: null, label: "Semua" },
  { value: "processing", label: "Perlu Diproses" },
  { value: "processed", label: "Dikirim" },
  { value: "finished", label: "Selesai" },
  { value: "pending", label: "Belum Dibayar" },
  { value: "cancelled", label: "Dibatalkan" },
];
const negoFilters = [
  { value: "pending", label: "Menunggu" },
  { value: "accepted", label: "Diterima" },
  { value: "used", label: "Dipakai" },
  { value: "rejected", label: "Ditolak" },
  { value: null, label: "Semua" },
];

const filteredProducts = computed(() => {
  const q = productQuery.value.trim().toLowerCase();
  return q ? products.value.filter((p) => p.name.toLowerCase().includes(q)) : products.value;
});
const filteredOrders = computed(() =>
  orderFilter.value ? orders.value.filter((o) => o.status === orderFilter.value) : orders.value
);
const filteredNegos = computed(() =>
  negoFilter.value ? negos.value.filter((n) => n.status === negoFilter.value) : negos.value
);

const stats = computed(() => [
  { label: "Produk aktif", value: products.value.filter((p) => p.status === "available").length, tab: "produk" },
  { label: "Pesanan perlu diproses", value: orders.value.filter((o) => o.status === "processing").length, tab: "pesanan" },
  { label: "Nego menunggu", value: negos.value.filter((n) => n.status === "pending").length, tab: "nego" },
  {
    label: "Pendapatan selesai",
    value: formatPrice(
      orders.value.filter((o) => o.status === "finished").reduce((sum, o) => sum + Number(o.total_price), 0)
    ),
    tab: "pesanan",
  },
]);

const loadProducts = async () => {
  loading.products = true;
  try {
    products.value = await myProducts();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memuat produk"));
  } finally {
    loading.products = false;
  }
};

const loadOrders = async () => {
  loading.orders = true;
  try {
    orders.value = await incomingOrders();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memuat pesanan"));
  } finally {
    loading.orders = false;
  }
};

const loadNegos = async () => {
  loading.negos = true;
  try {
    negos.value = await sellerNegos();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memuat nego"));
  } finally {
    loading.negos = false;
  }
};

const openCreate = () => {
  editingProduct.value = null;
  showForm.value = true;
};

const openEdit = (product) => {
  editingProduct.value = product;
  showForm.value = true;
};

const toggleVisibility = async (product) => {
  busyKey.value = `p-${product.id}`;
  const data = new FormData();
  data.append("status", product.status === "available" ? "unavailable" : "available");
  try {
    await updateProduct(product.id, data);
    await loadProducts();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal mengubah status produk"));
  } finally {
    busyKey.value = null;
  }
};

const activeOrdersWarning = ({ unpaid_orders: unpaid = 0, ongoing_orders: ongoing = 0 }) => {
  const lines = [];
  if (unpaid > 0) lines.push(`${unpaid} pesanan belum dibayar akan dibatalkan otomatis.`);
  if (ongoing > 0) lines.push(`${ongoing} pesanan yang sudah dibayar tetap harus kamu proses sampai selesai.`);
  return lines.join(" ");
};

const removeProduct = async (product) => {
  const confirm = await useSwal().confirmAction(
    "Hapus produk?",
    `${product.name} akan dihapus dari katalog. Riwayat pesanan tetap tersimpan.`
  );
  if (!confirm.isConfirmed) return;
  busyKey.value = `p-${product.id}`;
  try {
    try {
      await deleteProduct(product.id);
    } catch (err) {
      if (err?.response?.status !== 409) throw err;
      const forced = await useSwal().confirmAction(
        "Masih ada pesanan aktif",
        `${activeOrdersWarning(err.response.data?.data || {})} Tetap hapus produk ini?`
      );
      if (!forced.isConfirmed) return;
      await deleteProduct(product.id, true);
      await loadOrders();
    }
    useSwal().showSuccess("Produk dihapus");
    await loadProducts();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal menghapus produk"));
  } finally {
    busyKey.value = null;
  }
};

const processIncoming = async (order) => {
  const confirm = await useSwal().confirmAction(
    "Proses pesanan?",
    `Tandai ${order.quantity}× ${order.product_name || order.product?.name} sebagai dikirim/diserahkan ke pembeli.`,
    "question"
  );
  if (!confirm.isConfirmed) return;
  busyKey.value = `o-${order.id}`;
  try {
    await processOrder(order.id);
    useSwal().showSuccess("Pesanan ditandai dikirim");
    await loadOrders();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memproses pesanan"));
  } finally {
    busyKey.value = null;
  }
};

const respondNego = async (nego, accept) => {
  const confirm = await useSwal().confirmAction(
    accept ? "Terima nego?" : "Tolak nego?",
    accept
      ? `${nego.user?.name} bisa membeli ${nego.product?.name} seharga ${formatPrice(nego.nego_price)}.`
      : `Penawaran ${formatPrice(nego.nego_price)} dari ${nego.user?.name} akan ditolak.`,
    accept ? "question" : "warning"
  );
  if (!confirm.isConfirmed) return;
  busyKey.value = `n-${nego.id}`;
  try {
    await (accept ? acceptNego(nego.id) : declineNego(nego.id));
    useSwal().showSuccess(accept ? "Nego diterima" : "Nego ditolak");
    await loadNegos();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal merespon nego"));
  } finally {
    busyKey.value = null;
  }
};

const discountOf = (nego) => {
  const price = Number(nego.product?.price || 0);
  return price ? Math.round(((price - Number(nego.nego_price)) / price) * 100) : 0;
};

onMounted(async () => {
  await Promise.all([loadProducts(), loadOrders(), loadNegos()]);
  if (route.query.new) {
    openCreate();
    router.replace({ query: { tab: "produk" } });
  }
});
</script>

<template>
  <div class="relative min-h-dvh overflow-hidden text-slate-100">
    <PageBackground />

    <SellerProductForm
      :isOpen="showForm"
      :product="editingProduct"
      @close="showForm = false"
      @saved="loadProducts"
    />

    <section class="relative mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="reveal">
          <h1 class="text-4xl font-extrabold sm:text-5xl">Seller Center</h1>
          <p class="mt-2 text-slate-400">Kelola produk, pesanan masuk, dan penawaran harga.</p>
        </div>
        <div class="reveal flex gap-2" data-delay="80">
          <NuxtLink
            v-if="useAuth().user.value?.data?.id"
            :to="`/penjual/${useAuth().user.value.data.id}`"
            class="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-white/15 transition-colors hover:bg-white/10"
          >
            Lihat toko saya
          </NuxtLink>
          <button
            @click="openCreate"
            class="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-sky-100"
          >
            Tambah produk
          </button>
        </div>
      </div>

      <div v-stagger class="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          v-for="s in stats"
          :key="s.label"
          @click="setTab(s.tab)"
          class="rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-left backdrop-blur-xl transition hover:border-white/20"
        >
          <p class="text-xs text-slate-400">{{ s.label }}</p>
          <p class="tabular-price mt-1 text-2xl font-extrabold text-slate-100">{{ s.value }}</p>
        </button>
      </div>

      <div class="reveal mt-8" data-delay="140">
        <SegmentedTabs :model-value="activeTab" :options="tabs" @update:model-value="setTab" />
      </div>
    </section>

    <section class="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <Transition name="swap" mode="out-in">
      <div v-if="activeTab === 'produk'" key="produk" class="space-y-4">
        <input
          v-model="productQuery"
          type="search"
          placeholder="Cari produk saya..."
          class="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none focus:ring-2 focus:ring-sky-400/20 sm:max-w-sm"
        />

        <div v-if="loading.products" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="i in 3" :key="i" class="h-64 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60"></div>
        </div>

        <div v-else-if="!products.length" class="rounded-2xl border border-white/10 bg-slate-900/60 p-10 text-center">
          <p class="text-lg font-semibold">Belum ada produk</p>
          <p class="mt-1 text-sm text-slate-400">Tambahkan produk pertamamu agar bisa dibeli.</p>
          <button
            @click="openCreate"
            class="mt-5 rounded-lg bg-gradient-to-r from-sky-500/90 to-indigo-600/90 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20"
          >
            Tambah Produk
          </button>
        </div>

        <div v-else v-stagger class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="product in filteredProducts"
            :key="product.id"
            class="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl"
            :class="product.status !== 'available' ? 'opacity-70' : ''"
          >
            <NuxtLink :to="`/produk/${product.id}`" class="relative block aspect-[4/3] bg-slate-800">
              <img :src="product.image1" :alt="product.name" class="h-full w-full object-cover" />
              <div class="absolute left-3 top-3 flex gap-2">
                <StatusBadge
                  :label="product.status === 'available' ? 'Tampil' : 'Disembunyikan'"
                  :classes="product.status === 'available' ? 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/30' : 'bg-slate-500/30 text-slate-200 ring-slate-400/30'"
                />
                <StatusBadge
                  v-if="product.quantity < 1"
                  label="Stok habis"
                  classes="bg-red-500/20 text-red-300 ring-red-500/30"
                />
              </div>
            </NuxtLink>
            <div class="space-y-3 p-4">
              <div>
                <p class="truncate font-semibold text-slate-100">{{ product.name }}</p>
                <p class="text-xs text-slate-400">{{ product.category }}</p>
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="font-semibold text-sky-300">{{ formatPrice(product.price) }}</span>
                <span class="text-slate-400">Stok {{ product.quantity }}</span>
              </div>
              <div class="grid grid-cols-3 gap-2">
                <button
                  @click="openEdit(product)"
                  class="rounded-lg border border-white/15 bg-white/5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                >
                  Edit
                </button>
                <button
                  @click="toggleVisibility(product)"
                  :disabled="busyKey === `p-${product.id}`"
                  class="rounded-lg border border-white/15 bg-white/5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
                >
                  {{ product.status === "available" ? "Sembunyikan" : "Tampilkan" }}
                </button>
                <button
                  @click="removeProduct(product)"
                  :disabled="busyKey === `p-${product.id}`"
                  class="rounded-lg border border-red-400/30 bg-red-500/10 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="activeTab === 'pesanan'" key="pesanan" class="space-y-4">
        <SegmentedTabs v-model="orderFilter" :options="orderFilters" size="sm" />

        <div v-if="loading.orders" class="space-y-3">
          <div v-for="i in 3" :key="i" class="h-28 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60"></div>
        </div>
        <div v-else-if="!filteredOrders.length" class="rounded-2xl border border-white/10 bg-slate-900/60 p-10 text-center text-slate-400">
          Belum ada pesanan di filter ini.
        </div>

        <div v-else :key="String(orderFilter)" v-stagger class="space-y-4">
        <div
          v-for="order in filteredOrders"
          :key="order.id"
          class="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-xl sm:p-5"
        >
          <div class="flex gap-4">
            <img :src="order.product?.image1" :alt="order.product_name || order.product?.name" class="h-16 w-16 flex-shrink-0 rounded-xl object-cover ring-1 ring-white/10" />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="truncate font-semibold text-slate-100">{{ order.product_name || order.product?.name }}</p>
                  <p class="text-xs text-slate-400">
                    {{ formatDate(order.created_at) }}
                  </p>
                </div>
                <StatusBadge :label="orderStatus[order.status]?.label || order.status" :classes="orderStatus[order.status]?.classes" />
              </div>
              <div class="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                <p class="text-slate-400">Pembeli: <span class="text-slate-200">{{ order.user?.name }}</span></p>
                <p class="text-slate-400">Jumlah: <span class="text-slate-200">{{ order.quantity }}×</span></p>
                <p class="text-slate-400">Total: <span class="font-semibold text-sky-300">{{ formatPrice(order.total_price) }}</span></p>
              </div>
              <p v-if="order.address" class="mt-1 text-sm text-slate-400">Alamat: <span class="text-slate-300">{{ order.address }}</span></p>
              <p v-if="order.user?.phone" class="mt-1 text-sm text-slate-400">Kontak: <span class="text-slate-300">{{ order.user.phone }}</span></p>
              <p v-if="order.transaction?.payment_method" class="mt-1 text-xs text-slate-500">
                Dibayar via {{ paymentLabel(order.transaction.payment_method) }}
              </p>
            </div>
          </div>
          <div v-if="order.status === 'processing'" class="mt-4 flex justify-end border-t border-white/10 pt-4">
            <button
              @click="processIncoming(order)"
              :disabled="busyKey === `o-${order.id}`"
              class="rounded-lg bg-gradient-to-r from-sky-500/90 to-indigo-600/90 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:from-sky-500 hover:to-indigo-600 disabled:opacity-50"
            >
              Tandai Dikirim
            </button>
          </div>
        </div>
        </div>
      </div>

      <div v-else key="nego" class="space-y-4">
        <SegmentedTabs v-model="negoFilter" :options="negoFilters" size="sm" />

        <div v-if="loading.negos" class="space-y-3">
          <div v-for="i in 3" :key="i" class="h-28 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60"></div>
        </div>
        <div v-else-if="!filteredNegos.length" class="rounded-2xl border border-white/10 bg-slate-900/60 p-10 text-center text-slate-400">
          Tidak ada penawaran di filter ini.
        </div>

        <div v-else :key="String(negoFilter)" v-stagger class="space-y-4">
        <div
          v-for="nego in filteredNegos"
          :key="nego.id"
          class="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-xl sm:p-5"
        >
          <div class="flex gap-4">
            <img :src="nego.product?.image1" :alt="nego.product?.name" class="h-16 w-16 flex-shrink-0 rounded-xl object-cover ring-1 ring-white/10" />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="truncate font-semibold text-slate-100">{{ nego.product?.name }}</p>
                  <p class="text-xs text-slate-400">dari {{ nego.user?.name }}, {{ formatDate(nego.created_at) }}</p>
                </div>
                <StatusBadge :label="negoStatus[nego.status]?.label || nego.status" :classes="negoStatus[nego.status]?.classes" />
              </div>
              <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span class="text-slate-400">Harga: <span class="text-slate-300">{{ formatPrice(nego.product?.price) }}</span></span>
                <span class="text-slate-400">Tawaran: <span class="font-semibold text-sky-300">{{ formatPrice(nego.nego_price) }}</span></span>
                <span v-if="discountOf(nego) > 0" class="text-amber-300">-{{ discountOf(nego) }}%</span>
              </div>
            </div>
          </div>
          <div v-if="nego.status === 'pending'" class="mt-4 flex justify-end gap-2 border-t border-white/10 pt-4">
            <button
              @click="respondNego(nego, false)"
              :disabled="busyKey === `n-${nego.id}`"
              class="rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
            >
              Tolak
            </button>
            <button
              @click="respondNego(nego, true)"
              :disabled="busyKey === `n-${nego.id}`"
              class="rounded-lg bg-emerald-500/90 px-4 py-2 text-sm font-semibold text-white ring-1 ring-emerald-400/50 transition hover:bg-emerald-500 disabled:opacity-50"
            >
              Terima
            </button>
          </div>
        </div>
        </div>
      </div>
      </Transition>
    </section>
  </div>
</template>
