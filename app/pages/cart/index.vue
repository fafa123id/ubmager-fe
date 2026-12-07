<script setup>
definePageMeta({
  middleware: "auth",
});

const { items, loading, fetchCart, updateQuantity, removeItem, clearCart, checkoutCart } = useCart();
const { formatPrice, apiError } = useFormat();
const { APP_FEE, OTHER_FEE } = usePaymentMethods();

const selectedIds = ref([]);
const busyId = ref(null);
const showCheckout = ref(false);
const payMethod = ref(null);
const checkingOut = ref(false);
const checkoutError = ref(null);

const availableItems = computed(() => items.value.filter((i) => i.is_available));
const selectedItems = computed(() => items.value.filter((i) => selectedIds.value.includes(i.id)));
const allSelected = computed(
  () => availableItems.value.length > 0 && availableItems.value.every((i) => selectedIds.value.includes(i.id))
);
const subtotal = computed(() => selectedItems.value.reduce((sum, i) => sum + Number(i.subtotal), 0));
const fees = computed(() => (selectedItems.value.length ? APP_FEE + OTHER_FEE : 0));
const total = computed(() => subtotal.value + fees.value);

const groupedBySeller = computed(() => {
  const groups = {};
  for (const item of items.value) {
    const key = item.product.seller?.id ?? "unknown";
    if (!groups[key]) groups[key] = { seller: item.product.seller, items: [] };
    groups[key].items.push(item);
  }
  return Object.values(groups);
});

const load = async () => {
  try {
    await fetchCart();
    const validIds = availableItems.value.map((i) => i.id);
    selectedIds.value = selectedIds.value.length
      ? selectedIds.value.filter((id) => validIds.includes(id))
      : validIds;
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memuat keranjang"));
  }
};

const toggleAll = () => {
  selectedIds.value = allSelected.value ? [] : availableItems.value.map((i) => i.id);
};

const toggleItem = (item) => {
  if (!item.is_available) return;
  selectedIds.value = selectedIds.value.includes(item.id)
    ? selectedIds.value.filter((id) => id !== item.id)
    : [...selectedIds.value, item.id];
};

const changeQuantity = async (item, quantity) => {
  if (quantity < 1 || quantity > item.product.stock || busyId.value) return;
  busyId.value = item.id;
  try {
    await updateQuantity(item.id, quantity);
    await load();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal mengubah jumlah"));
  } finally {
    busyId.value = null;
  }
};

const remove = async (item) => {
  const confirm = await useSwal().confirmAction("Hapus produk?", `${item.product.name} akan dihapus dari keranjang.`);
  if (!confirm.isConfirmed) return;
  busyId.value = item.id;
  try {
    await removeItem(item.id);
    selectedIds.value = selectedIds.value.filter((id) => id !== item.id);
    await load();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal menghapus produk"));
  } finally {
    busyId.value = null;
  }
};

const clearAll = async () => {
  const confirm = await useSwal().confirmAction("Kosongkan keranjang?", "Semua produk di keranjang akan dihapus.");
  if (!confirm.isConfirmed) return;
  try {
    await clearCart();
    selectedIds.value = [];
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal mengosongkan keranjang"));
  }
};

const openCheckout = () => {
  if (!selectedItems.value.length) {
    useSwal().showInfo("Pilih produk", "Pilih minimal satu produk untuk checkout.");
    return;
  }
  checkoutError.value = null;
  showCheckout.value = true;
};

const submitCheckout = async () => {
  if (!payMethod.value) {
    checkoutError.value = "Pilih metode pembayaran terlebih dahulu";
    return;
  }
  const confirm = await useSwal().confirmAction(
    "Konfirmasi Checkout",
    `Anda akan membayar ${formatPrice(total.value)} untuk ${selectedItems.value.length} produk. Lanjutkan?`
  );
  if (!confirm.isConfirmed) return;

  checkingOut.value = true;
  checkoutError.value = null;
  try {
    const res = await checkoutCart(selectedIds.value, payMethod.value);
    showCheckout.value = false;
    const target = res.data.orders.length === 1 ? `/order/${res.data.orders[0].id}` : `/transaction/${res.data.receipt}`;
    history.replaceState(null, "", target);
    window.location.href = res.data.payment_url;
  } catch (err) {
    checkoutError.value = apiError(err, "Gagal memproses checkout");
    await load();
  } finally {
    checkingOut.value = false;
  }
};

onMounted(load);
</script>

<template>
  <div class="relative min-h-dvh overflow-hidden text-slate-100">
    <PageBackground />

    <section class="relative mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="reveal text-4xl font-extrabold sm:text-5xl">Keranjang</h1>
          <p class="reveal mt-2 text-slate-400" data-delay="60">Pilih produk yang mau dibayar. Semua dibayar sekali dalam satu transaksi.</p>
        </div>
        <button
          v-if="items.length"
          @click="clearAll"
          class="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300"
        >
          Kosongkan
        </button>
      </div>
    </section>

    <section class="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div v-if="loading && !items.length" class="grid gap-6 lg:grid-cols-3">
        <div class="space-y-4 lg:col-span-2">
          <div v-for="i in 3" :key="i" class="h-32 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60"></div>
        </div>
        <div class="h-64 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60"></div>
      </div>

      <EmptyState
        v-else-if="!items.length"
        title="Keranjang masih kosong"
        description="Yuk cari produk atau jasa dari komunitas kampus."
        action-label="Jelajahi Produk"
        action-to="/produk"
      />

      <div v-else class="grid gap-6 lg:grid-cols-3">
        <div v-stagger class="space-y-4 lg:col-span-2">
          <label
            class="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm backdrop-blur-xl"
          >
            <input
              type="checkbox"
              :checked="allSelected"
              @change="toggleAll"
              class="h-4 w-4 rounded border-white/30 bg-slate-800 accent-sky-500"
            />
            <span class="font-medium text-slate-200">Pilih semua ({{ availableItems.length }})</span>
          </label>

          <div
            v-for="group in groupedBySeller"
            :key="group.seller?.id ?? 'unknown'"
            class="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl"
          >
            <div class="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-sm">
              <span class="h-2 w-2 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500"></span>
              <NuxtLink
                v-if="group.seller?.id"
                :to="`/penjual/${group.seller.id}`"
                class="font-semibold text-slate-200 transition-colors hover:text-sky-300"
              >
                {{ group.seller.name }}
              </NuxtLink>
              <span v-else class="font-semibold text-slate-200">Penjual</span>
            </div>

            <div
              v-for="item in group.items"
              :key="item.id"
              class="flex gap-4 border-b border-white/5 p-4 last:border-b-0"
              :class="!item.is_available ? 'opacity-60' : ''"
            >
              <input
                type="checkbox"
                :checked="selectedIds.includes(item.id)"
                :disabled="!item.is_available"
                @change="toggleItem(item)"
                class="mt-1 h-4 w-4 flex-shrink-0 rounded border-white/30 bg-slate-800 accent-sky-500 disabled:cursor-not-allowed"
              />
              <NuxtLink :to="`/produk/${item.product.id}`" class="flex-shrink-0">
                <img
                  :src="item.product.image1"
                  :alt="item.product.name"
                  class="h-20 w-20 rounded-xl object-cover ring-1 ring-white/10"
                />
              </NuxtLink>

              <div class="min-w-0 flex-1">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <NuxtLink
                      :to="`/produk/${item.product.id}`"
                      class="block truncate font-semibold text-slate-100 hover:text-sky-300"
                    >
                      {{ item.product.name }}
                    </NuxtLink>
                    <p class="text-xs text-slate-400">{{ item.product.category }}</p>
                  </div>
                  <button
                    @click="remove(item)"
                    :disabled="busyId === item.id"
                    class="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-500/10 hover:text-red-300"
                    aria-label="Hapus"
                  >
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>

                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <span v-if="item.nego_price !== null" class="text-sm text-slate-500 line-through">
                    {{ formatPrice(item.price) }}
                  </span>
                  <span class="font-semibold text-sky-300">{{ formatPrice(item.unit_price) }}</span>
                  <StatusBadge
                    v-if="item.nego_price !== null"
                    label="Harga nego"
                    classes="bg-emerald-500/20 text-emerald-300 ring-emerald-500/30"
                  />
                  <StatusBadge
                    v-if="!item.is_available"
                    :label="item.product.stock < 1 || item.product.status !== 'available' ? 'Tidak tersedia' : `Stok tersisa ${item.product.stock}`"
                    classes="bg-red-500/20 text-red-300 ring-red-500/30"
                  />
                </div>

                <div class="mt-3 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2">
                    <button
                      @click="changeQuantity(item, item.quantity - 1)"
                      :disabled="item.quantity <= 1 || busyId === item.id"
                      class="h-8 w-8 rounded-lg bg-slate-700 font-semibold text-slate-200 transition-colors hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600"
                    >
                      −
                    </button>
                    <span class="w-8 text-center text-sm font-semibold">{{ item.quantity }}</span>
                    <button
                      @click="changeQuantity(item, item.quantity + 1)"
                      :disabled="item.quantity >= item.product.stock || busyId === item.id"
                      class="h-8 w-8 rounded-lg bg-slate-700 font-semibold text-slate-200 transition-colors hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600"
                    >
                      +
                    </button>
                  </div>
                  <span class="text-sm font-semibold text-slate-200">{{ formatPrice(item.subtotal) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside class="reveal lg:sticky lg:top-24 lg:self-start" data-delay="120">
          <div class="space-y-3 rounded-2xl border border-white/10 bg-slate-900/60 p-5 backdrop-blur-xl">
            <h2 class="text-lg font-semibold">Ringkasan</h2>
            <div class="flex items-center justify-between text-sm text-slate-300">
              <span>Subtotal ({{ selectedItems.length }} produk)</span>
              <span class="font-semibold">{{ formatPrice(subtotal) }}</span>
            </div>
            <div class="flex items-center justify-between text-sm text-slate-300">
              <span>Biaya Aplikasi</span>
              <span class="font-semibold">{{ formatPrice(fees ? APP_FEE : 0) }}</span>
            </div>
            <div class="flex items-center justify-between text-sm text-slate-300">
              <span>Biaya Lainnya</span>
              <span class="font-semibold">{{ formatPrice(fees ? OTHER_FEE : 0) }}</span>
            </div>
            <div class="flex items-center justify-between border-t border-white/10 pt-3">
              <span class="font-semibold text-slate-200">Total</span>
              <Transition name="swap" mode="out-in">
                <span :key="total" class="tabular-price text-2xl font-extrabold text-white">{{ formatPrice(total) }}</span>
              </Transition>
            </div>
            <button
              @click="openCheckout"
              :disabled="!selectedItems.length"
              class="mt-2 w-full rounded-lg bg-gradient-to-r from-sky-500 to-indigo-600 py-3 text-sm font-semibold text-white ring-1 ring-white/20 transition-all hover:from-sky-600 hover:to-indigo-700 disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-500"
            >
              Checkout ({{ selectedItems.length }})
            </button>
            <p class="text-xs text-slate-500">Biaya aplikasi dibayar sekali per checkout, berapa pun jumlah produknya.</p>
          </div>
        </aside>
      </div>
    </section>

    <MyModal
      id="cart-checkout-modal"
      :show="showCheckout"
      @close="showCheckout = false"
      maxWidth="2xl"
    >
      <div class="max-h-[90dvh] overflow-auto rounded-2xl text-slate-200">
        <div class="border-b border-white/10 bg-slate-800/80 px-6 py-4 backdrop-blur">
          <h2 class="text-xl font-bold text-slate-100">Checkout Keranjang</h2>
        </div>
        <div class="space-y-6 p-6">
          <div class="space-y-2 rounded-xl border border-white/10 bg-white/5 p-4">
            <div v-for="item in selectedItems" :key="item.id" class="flex justify-between gap-3 text-sm">
              <span class="truncate text-slate-300">{{ item.quantity }}× {{ item.product.name }}</span>
              <span class="font-semibold">{{ formatPrice(item.subtotal) }}</span>
            </div>
            <div class="flex justify-between border-t border-white/10 pt-2 text-sm text-slate-400">
              <span>Biaya aplikasi & lainnya</span>
              <span>{{ formatPrice(fees) }}</span>
            </div>
            <div class="flex justify-between pt-1">
              <span class="font-semibold">Total Pembayaran</span>
              <span class="bg-gradient-to-r from-sky-400 to-indigo-500 bg-clip-text text-lg font-bold text-transparent">
                {{ formatPrice(total) }}
              </span>
            </div>
          </div>

          <PaymentMethodPicker v-model="payMethod" />

          <div v-if="checkoutError" class="rounded-lg border border-red-500/30 bg-red-500/10 p-3">
            <p class="text-sm text-red-300">{{ checkoutError }}</p>
          </div>
        </div>
        <div class="flex gap-3 border-t border-white/10 bg-slate-800/80 px-6 py-4 backdrop-blur">
          <button
            @click="showCheckout = false"
            class="flex-1 rounded-lg border border-white/10 bg-slate-700 py-3 font-semibold text-slate-200 transition-colors hover:bg-slate-600"
          >
            Batal
          </button>
          <button
            @click="submitCheckout"
            :disabled="checkingOut || !payMethod"
            class="flex-1 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-600 py-3 font-semibold text-white transition-all hover:from-sky-600 hover:to-indigo-700 disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-500"
          >
            {{ checkingOut ? "Memproses..." : "Bayar Sekarang" }}
          </button>
        </div>
      </div>
    </MyModal>
  </div>
</template>
