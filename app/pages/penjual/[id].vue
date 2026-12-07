<script setup>
const route = useRoute();
const sellerId = computed(() => route.params.id);

const { getProfile, getProducts, getReviews } = useSellerProfile();
const { formatPrice, apiError } = useFormat();
const { user } = useAuth();

const profile = ref(null);
const notFound = ref(false);
const loadingProfile = ref(true);

const tab = ref(route.query.tab === "ulasan" ? "ulasan" : "produk");

const products = ref([]);
const productMeta = ref({ current_page: 1, last_page: 1, total: 0 });
const loadingProducts = ref(false);
const category = ref(null);
const sort = ref("latest");
const search = ref("");
let searchTimer = null;

const reviews = ref([]);
const reviewMeta = ref({ current_page: 1, last_page: 1, total: 0, distribution: {} });
const loadingReviews = ref(false);
const starFilter = ref(null);

useHead({ title: () => (profile.value ? `${profile.value.name} | UBMager` : "Toko | UBMager") });

const isOwnShop = computed(() => profile.value && user.value?.data?.id === profile.value.id);
const joinedLabel = computed(() => {
  if (!profile.value?.joined_at) return "";
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(profile.value.joined_at));
});
const initials = computed(() =>
  (profile.value?.name || "?")
    .split(" ")
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("")
);

const tabs = computed(() => [
  { value: "produk", label: "Produk", count: profile.value?.stats.products ?? null },
  { value: "ulasan", label: "Ulasan", count: profile.value?.rating.count ?? null },
]);

const sortOptions = [
  { value: "latest", label: "Terbaru" },
  { value: "bestseller", label: "Terlaris" },
  { value: "price_asc", label: "Harga terendah" },
  { value: "price_desc", label: "Harga tertinggi" },
];

const starOptions = computed(() => [
  { value: null, label: "Semua" },
  ...[5, 4, 3, 2, 1].map((s) => ({ value: s, label: `${s} bintang`, count: reviewMeta.value.distribution?.[s] ?? 0 })),
]);

const distributionRows = computed(() => {
  const dist = reviewMeta.value.distribution || {};
  const total = Object.values(dist).reduce((a, b) => a + Number(b), 0) || 1;
  return [5, 4, 3, 2, 1].map((s) => ({ star: s, count: Number(dist[s] || 0), pct: (Number(dist[s] || 0) / total) * 100 }));
});

const loadProfile = async () => {
  loadingProfile.value = true;
  notFound.value = false;
  try {
    profile.value = await getProfile(sellerId.value);
  } catch (err) {
    if (err?.response?.status === 404) notFound.value = true;
    else useSwal().showError(apiError(err, "Gagal memuat toko"));
  } finally {
    loadingProfile.value = false;
  }
};

const loadProducts = async (append = false) => {
  loadingProducts.value = true;
  try {
    const page = append ? productMeta.value.current_page + 1 : 1;
    const { items, meta } = await getProducts(sellerId.value, {
      page,
      perpage: 12,
      sort: sort.value,
      category: category.value || undefined,
      query: search.value.trim() || undefined,
    });
    products.value = append ? [...products.value, ...items] : items;
    productMeta.value = meta;
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memuat produk"));
  } finally {
    loadingProducts.value = false;
  }
};

const loadReviews = async (append = false) => {
  loadingReviews.value = true;
  try {
    const page = append ? reviewMeta.value.current_page + 1 : 1;
    const { items, meta } = await getReviews(sellerId.value, {
      page,
      perpage: 6,
      rating: starFilter.value || undefined,
    });
    reviews.value = append ? [...reviews.value, ...items] : items;
    reviewMeta.value = meta;
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memuat ulasan"));
  } finally {
    loadingReviews.value = false;
  }
};

const productListKey = computed(() => `${category.value}-${sort.value}-${search.value}`);

watch([category, sort], () => loadProducts());
watch(search, () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadProducts(), 350);
});
watch(starFilter, () => loadReviews());
watch(tab, (value) => {
  useRouter().replace({ query: value === "ulasan" ? { tab: "ulasan" } : {} });
  if (value === "ulasan" && !reviews.value.length) loadReviews();
});

const share = async () => {
  const url = window.location.href.split("?")[0];
  try {
    if (navigator.share) {
      await navigator.share({ title: profile.value?.name, url });
    } else {
      await navigator.clipboard.writeText(url);
      useSwal().showSuccess("Link toko disalin");
    }
  } catch {}
};

const formatReviewDate = (value) =>
  value ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value)) : "";

onMounted(async () => {
  await loadProfile();
  if (notFound.value) return;
  await loadProducts();
  if (tab.value === "ulasan") loadReviews();
});

onBeforeUnmount(() => clearTimeout(searchTimer));
</script>

<template>
  <div class="relative min-h-dvh overflow-hidden text-slate-100">
    <PageBackground />

    <section v-if="notFound" class="relative mx-auto max-w-3xl px-4 py-24 sm:px-6">
      <EmptyState
        title="Toko tidak ditemukan"
        description="Penjual ini mungkin sudah tidak aktif atau link-nya salah."
        action-label="Cari produk lain"
        action-to="/produk"
      />
    </section>

    <template v-else>
      <section class="relative mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div v-if="loadingProfile" class="h-64 animate-pulse rounded-[32px] border border-white/[0.08] bg-slate-900/60"></div>

        <div
          v-else-if="profile"
          class="reveal relative overflow-hidden rounded-[32px] border border-white/[0.08] bg-slate-900/60 backdrop-blur-xl"
        >
          <div class="relative h-28 overflow-hidden bg-gradient-to-br from-sky-500/30 via-indigo-600/25 to-slate-900 sm:h-36">
            <div class="banner-glow absolute -left-10 top-0 h-40 w-72 rounded-full bg-sky-400/30 blur-3xl"></div>
            <div class="absolute inset-0 bg-[length:28px_28px] bg-[radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] opacity-40"></div>
          </div>

          <div class="relative px-6 pb-6 sm:px-8">
            <div class="-mt-12 flex flex-wrap items-end justify-between gap-5 sm:-mt-14">
              <div class="flex items-end gap-4">
                <div class="avatar-pop grid h-24 w-24 flex-shrink-0 place-items-center overflow-hidden rounded-[26px] bg-gradient-to-br from-sky-500 to-indigo-600 ring-4 ring-slate-950 sm:h-28 sm:w-28">
                  <img v-if="profile.image" :src="profile.image" :alt="profile.name" class="h-full w-full object-cover" />
                  <span v-else class="text-3xl font-extrabold text-white">{{ initials }}</span>
                </div>
                <div class="pb-1">
                  <h1 class="text-3xl font-extrabold sm:text-4xl">{{ profile.name }}</h1>
                  <p class="text-sm text-slate-400">
                    <span v-if="profile.username">@{{ profile.username }}</span>
                    <span v-if="joinedLabel">{{ profile.username ? ", " : "" }}bergabung sejak {{ joinedLabel }}</span>
                  </p>
                </div>
              </div>

              <div class="flex gap-2">
                <button
                  @click="share"
                  class="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-white/15 transition-colors hover:bg-white/10"
                >
                  Bagikan toko
                </button>
                <NuxtLink
                  v-if="isOwnShop"
                  to="/seller"
                  class="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-sky-100"
                >
                  Kelola toko
                </NuxtLink>
              </div>
            </div>

            <p v-if="profile.bio" class="mt-5 max-w-2xl text-slate-300">{{ profile.bio }}</p>

            <dl v-stagger class="mt-6 grid grid-cols-3 gap-3 sm:max-w-xl">
              <button
                type="button"
                @click="tab = 'ulasan'"
                class="rounded-2xl bg-white/[0.04] p-4 text-left ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.08]"
              >
                <dt class="text-xs text-slate-400">Rating</dt>
                <dd class="mt-1 flex items-baseline gap-1.5">
                  <span class="tabular-price text-2xl font-extrabold">{{ profile.rating.average ? profile.rating.average.toFixed(1) : "—" }}</span>
                  <svg class="h-4 w-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.07 3.29a1 1 0 0 0 .95.69h3.46c.97 0 1.37 1.24.59 1.81l-2.8 2.03a1 1 0 0 0-.36 1.12l1.07 3.3c.3.91-.76 1.68-1.54 1.11l-2.8-2.03a1 1 0 0 0-1.18 0l-2.8 2.03c-.78.57-1.84-.2-1.54-1.12l1.07-3.29a1 1 0 0 0-.36-1.12L2.98 8.72c-.78-.57-.38-1.81.59-1.81h3.46a1 1 0 0 0 .95-.69l1.07-3.29Z" />
                  </svg>
                </dd>
                <p class="text-xs text-slate-500">{{ profile.rating.count }} ulasan</p>
              </button>
              <div class="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/[0.08]">
                <dt class="text-xs text-slate-400">Produk</dt>
                <dd class="tabular-price mt-1 text-2xl font-extrabold">{{ profile.stats.products }}</dd>
                <p class="text-xs text-slate-500">sedang dijual</p>
              </div>
              <div class="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/[0.08]">
                <dt class="text-xs text-slate-400">Terjual</dt>
                <dd class="tabular-price mt-1 text-2xl font-extrabold">{{ profile.stats.sold }}</dd>
                <p class="text-xs text-slate-500">barang selesai</p>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section v-if="profile" class="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div class="sticky top-16 z-20 -mx-1 mb-6 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-b from-[#0b1220] via-[#0b1220]/90 to-transparent px-1 pb-3 pt-2">
          <SegmentedTabs v-model="tab" :options="tabs" />
        </div>

        <Transition name="swap" mode="out-in">
          <div v-if="tab === 'produk'" key="produk" class="grid gap-8 lg:grid-cols-[220px_1fr]">
            <aside class="reveal lg:sticky lg:top-36 lg:self-start">
              <p class="mb-3 text-sm font-semibold text-slate-300">Kategori</p>
              <div class="hide-scrollbar flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
                <button
                  @click="category = null"
                  class="flex flex-shrink-0 items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-left text-sm transition-colors"
                  :class="category === null ? 'bg-white/10 text-white ring-1 ring-white/15' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'"
                >
                  Semua produk
                  <span class="text-xs tabular-nums text-slate-500">{{ profile.stats.products }}</span>
                </button>
                <button
                  v-for="c in profile.categories"
                  :key="c.category"
                  @click="category = c.category"
                  class="flex flex-shrink-0 items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-left text-sm transition-colors"
                  :class="category === c.category ? 'bg-white/10 text-white ring-1 ring-white/15' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'"
                >
                  {{ c.category }}
                  <span class="text-xs tabular-nums text-slate-500">{{ c.total }}</span>
                </button>
              </div>
            </aside>

            <div class="min-w-0">
              <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <SegmentedTabs v-model="sort" :options="sortOptions" size="sm" />
                <input
                  v-model="search"
                  type="search"
                  placeholder="Cari di toko ini"
                  class="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none sm:w-60"
                />
              </div>

              <div v-if="loadingProducts && !products.length" class="grid grid-cols-2 gap-4 xl:grid-cols-3">
                <div v-for="i in 6" :key="i" class="aspect-[3/4] animate-pulse rounded-[22px] bg-slate-900/60"></div>
              </div>

              <div v-else-if="!products.length" class="rounded-[22px] border border-white/[0.08] bg-slate-900/60 p-12 text-center">
                <p class="font-semibold">Tidak ada produk yang cocok</p>
                <p class="mt-1 text-sm text-slate-400">Coba kategori lain atau ubah kata kunci.</p>
              </div>

              <div v-else :key="productListKey" v-stagger class="grid grid-cols-2 gap-4 xl:grid-cols-3">
                <ProductCard v-for="product in products" :key="product.id" :product="product" />
              </div>

              <div v-if="productMeta.current_page < productMeta.last_page" class="mt-8 flex justify-center">
                <button
                  @click="loadProducts(true)"
                  :disabled="loadingProducts"
                  class="rounded-xl px-6 py-3 text-sm font-semibold text-slate-200 ring-1 ring-white/15 transition-colors hover:bg-white/10 disabled:opacity-50"
                >
                  {{ loadingProducts ? "Memuat..." : `Tampilkan lebih banyak (${productMeta.total - products.length} lagi)` }}
                </button>
              </div>
            </div>
          </div>

          <div v-else key="ulasan" class="grid gap-8 lg:grid-cols-[280px_1fr]">
            <aside class="reveal lg:sticky lg:top-36 lg:self-start">
              <div class="rounded-[22px] border border-white/[0.08] bg-slate-900/60 p-6">
                <p class="tabular-price text-5xl font-extrabold">
                  {{ profile.rating.average ? profile.rating.average.toFixed(1) : "—" }}
                </p>
                <p class="mt-1 text-sm text-slate-400">dari {{ profile.rating.count }} ulasan pembeli</p>
                <div class="mt-5 space-y-2">
                  <div v-for="row in distributionRows" :key="row.star" class="flex items-center gap-3 text-xs">
                    <span class="w-3 text-slate-400">{{ row.star }}</span>
                    <div class="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        class="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500 transition-[width] duration-1000 ease-[cubic-bezier(.22,1,.36,1)]"
                        :style="{ width: `${row.pct}%` }"
                      ></div>
                    </div>
                    <span class="w-6 text-right tabular-nums text-slate-500">{{ row.count }}</span>
                  </div>
                </div>
              </div>
            </aside>

            <div class="min-w-0">
              <div class="mb-5">
                <SegmentedTabs v-model="starFilter" :options="starOptions" size="sm" />
              </div>

              <div v-if="loadingReviews && !reviews.length" class="space-y-3">
                <div v-for="i in 3" :key="i" class="h-32 animate-pulse rounded-[22px] bg-slate-900/60"></div>
              </div>

              <div v-else-if="!reviews.length" class="rounded-[22px] border border-white/[0.08] bg-slate-900/60 p-12 text-center">
                <p class="font-semibold">Belum ada ulasan</p>
                <p class="mt-1 text-sm text-slate-400">Ulasan muncul setelah pembeli menyelesaikan pesanan.</p>
              </div>

              <div v-else :key="String(starFilter)" v-stagger class="space-y-3">
                <article
                  v-for="review in reviews"
                  :key="review.id"
                  class="rounded-[22px] border border-white/[0.08] bg-slate-900/60 p-5"
                >
                  <header class="flex items-center justify-between gap-3">
                    <div class="flex min-w-0 items-center gap-3">
                      <img
                        v-if="review.user.image"
                        :src="review.user.image"
                        alt=""
                        class="h-9 w-9 rounded-full object-cover"
                      />
                      <span v-else class="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-sm font-bold">
                        {{ (review.user.name || "?").charAt(0) }}
                      </span>
                      <div class="min-w-0">
                        <p class="truncate text-sm font-semibold">{{ review.user.name }}</p>
                        <p class="text-xs text-slate-500">{{ formatReviewDate(review.created_at) }}</p>
                      </div>
                    </div>
                    <div class="flex gap-0.5" :aria-label="`${review.rating} dari 5 bintang`">
                      <svg
                        v-for="i in 5"
                        :key="i"
                        class="h-4 w-4"
                        :class="i <= review.rating ? 'text-amber-400' : 'text-slate-700'"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.07 3.29a1 1 0 0 0 .95.69h3.46c.97 0 1.37 1.24.59 1.81l-2.8 2.03a1 1 0 0 0-.36 1.12l1.07 3.3c.3.91-.76 1.68-1.54 1.11l-2.8-2.03a1 1 0 0 0-1.18 0l-2.8 2.03c-.78.57-1.84-.2-1.54-1.12l1.07-3.29a1 1 0 0 0-.36-1.12L2.98 8.72c-.78-.57-.38-1.81.59-1.81h3.46a1 1 0 0 0 .95-.69l1.07-3.29Z" />
                      </svg>
                    </div>
                  </header>

                  <p v-if="review.comment" class="mt-3 text-slate-200">{{ review.comment }}</p>
                  <img
                    v-if="review.image"
                    :src="review.image"
                    alt="Foto ulasan"
                    class="mt-3 h-28 w-28 rounded-xl object-cover ring-1 ring-white/10"
                  />

                  <NuxtLink
                    v-if="review.product.id"
                    :to="`/produk/${review.product.id}`"
                    class="mt-4 flex items-center gap-3 rounded-xl bg-white/[0.03] p-2 ring-1 ring-white/[0.06] transition-colors hover:bg-white/[0.07]"
                  >
                    <img :src="review.product.image1" alt="" class="h-10 w-10 rounded-lg object-cover" />
                    <span class="truncate text-sm text-slate-300">{{ review.product.name }}</span>
                  </NuxtLink>
                </article>
              </div>

              <div v-if="reviewMeta.current_page < reviewMeta.last_page" class="mt-8 flex justify-center">
                <button
                  @click="loadReviews(true)"
                  :disabled="loadingReviews"
                  class="rounded-xl px-6 py-3 text-sm font-semibold text-slate-200 ring-1 ring-white/15 transition-colors hover:bg-white/10 disabled:opacity-50"
                >
                  {{ loadingReviews ? "Memuat..." : "Tampilkan ulasan lain" }}
                </button>
              </div>
            </div>
          </div>
        </Transition>
      </section>
    </template>
  </div>
</template>

<style scoped>
.banner-glow {
  animation: banner-glow 14s ease-in-out infinite alternate;
}
@keyframes banner-glow {
  to {
    translate: 420px 10px;
  }
}
.avatar-pop {
  animation: avatar-pop 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) 0.15s both;
}
@keyframes avatar-pop {
  from {
    opacity: 0;
    scale: 0.7;
    rotate: -6deg;
  }
}
@media (prefers-reduced-motion: reduce) {
  .banner-glow,
  .avatar-pop {
    animation: none;
  }
}
</style>
