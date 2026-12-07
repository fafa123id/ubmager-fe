<script setup>
definePageMeta({
  middleware: "auth",
});

const { myNegos, cancelNego, statusMap } = useNego();
const { addToCart } = useCart();
const { formatPrice, formatDate, apiError } = useFormat();

const tabs = [
  { value: null, label: "Semua" },
  { value: "pending", label: "Menunggu" },
  { value: "accepted", label: "Diterima" },
  { value: "used", label: "Dipakai" },
  { value: "rejected", label: "Ditolak" },
  { value: "cancelled", label: "Dibatalkan" },
];

const activeTab = ref(null);
const negos = ref([]);
const loading = ref(true);
const busyId = ref(null);
const listVersion = ref(0);
const checkoutProduct = ref(null);
const checkoutNego = ref(null);
const showCheckout = ref(false);

const load = async () => {
  loading.value = true;
  try {
    negos.value = await myNegos(activeTab.value);
    listVersion.value++;
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memuat nego"));
  } finally {
    loading.value = false;
  }
};

const selectTab = (value) => {
  activeTab.value = value;
  load();
};

const discountOf = (nego) => {
  const price = Number(nego.product?.price || 0);
  if (!price) return 0;
  return Math.round(((price - Number(nego.nego_price)) / price) * 100);
};

const cancel = async (nego) => {
  const confirm = await useSwal().confirmAction("Batalkan nego?", `Penawaran untuk ${nego.product?.name} akan dibatalkan.`);
  if (!confirm.isConfirmed) return;
  busyId.value = nego.id;
  try {
    await cancelNego(nego.id);
    useSwal().showSuccess("Nego dibatalkan");
    await load();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal membatalkan nego"));
  } finally {
    busyId.value = null;
  }
};

const buy = (nego) => {
  checkoutProduct.value = nego.product;
  checkoutNego.value = nego;
  showCheckout.value = true;
};

const toCart = async (nego) => {
  busyId.value = nego.id;
  try {
    await addToCart(nego.product_id, 1);
    useSwal().showSuccess("Masuk keranjang dengan harga nego");
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal menambahkan ke keranjang"));
  } finally {
    busyId.value = null;
  }
};

const handleCheckoutSuccess = (res) => {
  showCheckout.value = false;
  if (!res?.data?.payment_url) {
    useSwal().showError("URL pembayaran tidak tersedia.");
    return;
  }
  history.replaceState(null, "", `/order/${res.data.order.id}`);
  window.location.href = res.data.payment_url;
};

onMounted(load);
</script>

<template>
  <div class="relative min-h-dvh overflow-hidden text-slate-100">
    <PageBackground />

    <ProductCheckout
      v-if="checkoutProduct"
      :product="checkoutProduct"
      :nego="checkoutNego"
      :isOpen="showCheckout"
      @close="showCheckout = false"
      @checkout-success="handleCheckoutSuccess"
    />

    <section class="relative mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:px-8">
      <h1 class="reveal text-4xl font-extrabold sm:text-5xl">Nego saya</h1>
      <p class="reveal mt-2 text-slate-400" data-delay="60">Penawaran harga yang kamu ajukan ke penjual.</p>

      <div class="reveal mt-6" data-delay="100">
        <SegmentedTabs :model-value="activeTab" :options="tabs" @update:model-value="selectTab" />
      </div>
    </section>

    <section class="relative mx-auto max-w-5xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      <template v-if="loading && !listVersion">
        <div v-for="i in 3" :key="i" class="h-32 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60"></div>
      </template>

      <EmptyState
        v-else-if="!negos.length"
        title="Belum ada nego"
        description="Ajukan nego dari halaman detail produk. Harga nego yang diterima berlaku untuk satu kali pembelian."
        action-label="Cari Produk"
        action-to="/produk"
      />

      <div
        v-else
        :key="`negos-${listVersion}`"
        v-stagger="listVersion > 1 ? 'quick' : 'full'"
        class="space-y-4 transition-opacity duration-200"
        :class="loading ? 'pointer-events-none opacity-60' : ''"
      >
      <div
        v-for="nego in negos"
        :key="nego.id"
        class="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-xl sm:p-5"
      >
        <div class="flex gap-4">
          <NuxtLink :to="`/produk/${nego.product_id}`" class="flex-shrink-0">
            <img
              :src="nego.product?.image1"
              :alt="nego.product?.name"
              class="h-20 w-20 rounded-xl object-cover ring-1 ring-white/10"
            />
          </NuxtLink>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="min-w-0">
                <NuxtLink
                  :to="`/produk/${nego.product_id}`"
                  class="block truncate font-semibold text-slate-100 hover:text-sky-300"
                >
                  {{ nego.product?.name || "Produk dihapus" }}
                </NuxtLink>
                <p class="text-xs text-slate-400">
                  {{ nego.product?.user?.name }}, {{ formatDate(nego.created_at) }}
                </p>
              </div>
              <StatusBadge :label="statusMap[nego.status]?.label || nego.status" :classes="statusMap[nego.status]?.classes" />
            </div>
            <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span class="text-slate-500 line-through">{{ formatPrice(nego.product?.price) }}</span>
              <span class="font-semibold text-sky-300">{{ formatPrice(nego.nego_price) }}</span>
              <span v-if="discountOf(nego) > 0" class="text-emerald-300">-{{ discountOf(nego) }}%</span>
            </div>
          </div>
        </div>

        <div
          v-if="nego.status === 'pending' || nego.status === 'accepted'"
          class="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4 sm:flex-row sm:justify-end"
        >
          <button
            v-if="nego.status === 'pending'"
            @click="cancel(nego)"
            :disabled="busyId === nego.id"
            class="rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
          >
            Batalkan Nego
          </button>
          <template v-else>
            <button
              @click="toCart(nego)"
              :disabled="busyId === nego.id || !nego.product?.quantity"
              class="rounded-lg border border-sky-400/40 bg-sky-500/10 px-4 py-2 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-50"
            >
              + Keranjang
            </button>
            <button
              @click="buy(nego)"
              :disabled="!nego.product?.quantity"
              class="rounded-lg bg-gradient-to-r from-sky-500/90 to-indigo-600/90 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:from-sky-500 hover:to-indigo-600 disabled:opacity-50"
            >
              {{ nego.product?.quantity ? "Beli dengan Harga Nego" : "Stok Habis" }}
            </button>
          </template>
        </div>
      </div>
      </div>
    </section>
  </div>
</template>
