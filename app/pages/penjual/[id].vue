<script setup>
const route = useRoute();
const router = useRouter();
const sellerId = computed(() => route.params.id);

const { getProfile, getProducts, getReviews } = useSellerProfile();
const { apiError } = useFormat();
const { user } = useAuth();

const PRODUCTS_PER_PAGE = 12;
const REVIEWS_PER_PAGE = 6;

const profile = ref(null);
const notFound = ref(false);
const loadingProfile = ref(true);

const tab = ref(route.query.tab === "ulasan" ? "ulasan" : "produk");
const listTop = ref(null);

const products = ref([]);
const productPage = ref(1);
const productMeta = ref({ last_page: 1, total: 0 });
const loadingProducts = ref(true);
const category = ref(null);
const sort = ref("latest");
const search = ref("");
let searchTimer = null;

const reviews = ref([]);
const reviewPage = ref(1);
const reviewMeta = ref({ last_page: 1, total: 0, distribution: {} });
const loadingReviews = ref(false);
const reviewsLoaded = ref(false);
const starFilter = ref(null);
const productListVersion = ref(0);
const reviewListVersion = ref(0);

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
  { value: "price_asc", label: "Termurah" },
  { value: "price_desc", label: "Termahal" },
];

const starOptions = computed(() => [
  { value: null, label: "Semua" },
  ...[5, 4, 3, 2, 1].map((s) => ({ value: s, label: `${s}★`, count: reviewMeta.value.distribution?.[s] ?? 0 })),
]);

const distributionRows = computed(() => {
  const dist = reviewMeta.value.distribution || {};
  const total = Object.values(dist).reduce((a, b) => a + Number(b), 0) || 1;
  return [5, 4, 3, 2, 1].map((s) => ({ star: s, count: Number(dist[s] || 0), pct: (Number(dist[s] || 0) / total) * 100 }));
});

const scrollToList = () => {
  if (!listTop.value) return;
  const y = listTop.value.getBoundingClientRect().top + window.scrollY - 64;
  if (window.scrollY > y) window.scrollTo({ top: y, behavior: "smooth" });
};

const loadProfile = async () => {
  loadingProfile.value = true;
  try {
    profile.value = await getProfile(sellerId.value);
  } catch (err) {
    if (err?.response?.status === 404) notFound.value = true;
    else useSwal().showError(apiError(err, "Gagal memuat toko"));
  } finally {
    loadingProfile.value = false;
  }
};

const loadProducts = async () => {
  loadingProducts.value = true;
  try {
    const { items, meta } = await getProducts(sellerId.value, {
      page: productPage.value,
      perpage: PRODUCTS_PER_PAGE,
      sort: sort.value,
      category: category.value || undefined,
      query: search.value.trim() || undefined,
    });
    products.value = items;
    productMeta.value = meta;
    productListVersion.value++;
  } catch (err) {
    if (err?.response?.status !== 404) useSwal().showError(apiError(err, "Gagal memuat produk"));
  } finally {
    loadingProducts.value = false;
  }
};

const loadReviews = async () => {
  loadingReviews.value = true;
  try {
    const { items, meta } = await getReviews(sellerId.value, {
      page: reviewPage.value,
      perpage: REVIEWS_PER_PAGE,
      rating: starFilter.value || undefined,
    });
    reviews.value = items;
    reviewMeta.value = meta;
    reviewListVersion.value++;
    reviewsLoaded.value = true;
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memuat ulasan"));
  } finally {
    loadingReviews.value = false;
  }
};

const resetProducts = () => {
  productPage.value = 1;
  loadProducts();
};

const goProductPage = async (page) => {
  productPage.value = page;
  scrollToList();
  await loadProducts();
};

const goReviewPage = async (page) => {
  reviewPage.value = page;
  scrollToList();
  await loadReviews();
};

watch([category, sort], resetProducts);
watch(search, () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(resetProducts, 350);
});
watch(starFilter, () => {
  reviewPage.value = 1;
  loadReviews();
});
watch(tab, (value) => {
  router.replace({ query: value === "ulasan" ? { tab: "ulasan" } : {} });
  if (value === "ulasan" && !reviewsLoaded.value) loadReviews();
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

onMounted(() => {
  const jobs = [loadProfile(), loadProducts()];
  if (tab.value === "ulasan") jobs.push(loadReviews());
  Promise.all(jobs);
});

onBeforeUnmount(() => clearTimeout(searchTimer));
</script>

<template>
  <div class="relative min-h-dvh overflow-x-clip text-slate-100">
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
      <section class="relative mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <div v-if="loadingProfile" class="h-72 animate-pulse rounded-[28px] border border-white/[0.08] bg-slate-900/60 sm:h-64"></div>

        <div
          v-else-if="profile"
          class="reveal relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-slate-900/60 sm:rounded-[32px]"
        >
          <div class="relative h-24 overflow-hidden bg-gradient-to-br from-sky-500/30 via-indigo-600/25 to-slate-900 sm:h-36">
            <div class="banner-glow absolute -left-10 top-0 h-40 w-72 rounded-full bg-sky-400/30 blur-3xl"></div>
            <div class="absolute inset-0 bg-[length:28px_28px] bg-[radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] opacity-40"></div>
          </div>

          <div class="relative px-5 pb-5 sm:px-8 sm:pb-7">
            <div class="-mt-10 flex flex-col gap-4 sm:-mt-14 md:flex-row md:items-end md:justify-between">
              <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:gap-5">
                <div
                  class="avatar-pop grid h-20 w-20 flex-shrink-0 place-items-center overflow-hidden rounded-[22px] bg-gradient-to-br from-sky-500 to-indigo-600 ring-4 ring-slate-950 sm:h-28 sm:w-28 sm:rounded-[26px]"
                >
                  <img v-if="profile.image" :src="profile.image" :alt="profile.name" class="h-full w-full object-cover" />
                  <span v-else class="text-2xl font-extrabold text-white sm:text-3xl">{{ initials }}</span>
                </div>
                <div class="min-w-0 sm:pb-1">
                  <h1 class="break-words text-2xl font-extrabold leading-tight sm:text-4xl">{{ profile.name }}</h1>
                  <p class="mt-1 text-sm text-slate-400">
                    <span v-if="profile.username">@{{ profile.username }}</span>
                    <span v-if="joinedLabel" class="block sm:inline">
                      <span v-if="profile.username" class="hidden sm:inline">, </span>bergabung sejak {{ joinedLabel }}
                    </span>
                  </p>
                </div>
              </div>

              <div class="flex gap-2">
                <button
                  @click="share"
                  class="flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-white/15 transition-colors hover:bg-white/10 md:flex-none"
                >
                  Bagikan toko
                </button>
                <NuxtLink
                  v-if="isOwnShop"
                  to="/seller"
                  class="flex-1 rounded-xl bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-900 transition-colors hover:bg-sky-100 md:flex-none"
                >
                  Kelola toko
                </NuxtLink>
              </div>
            </div>

            <p v-if="profile.bio" class="mt-4 max-w-2xl text-sm text-slate-300 sm:text-base">{{ profile.bio }}</p>

            <dl class="mt-5 grid grid-cols-3 gap-2 sm:mt-6 sm:max-w-xl sm:gap-3">
              <button
                type="button"
                @click="tab = 'ulasan'"
                class="min-w-0 rounded-2xl bg-white/[0.04] p-3 text-left ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.08] sm:p-4"
              >
                <dt class="text-xs text-slate-400">Rating</dt>
                <dd class="mt-1 flex items-center gap-1">
                  <span class="tabular-price text-xl font-extrabold sm:text-2xl">{{ profile.rating.average ? profile.rating.average.toFixed(1) : "—" }}</span>
                  <svg class="h-4 w-4 flex-shrink-0 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.07 3.29a1 1 0 0 0 .95.69h3.46c.97 0 1.37 1.24.59 1.81l-2.8 2.03a1 1 0 0 0-.36 1.12l1.07 3.3c.3.91-.76 1.68-1.54 1.11l-2.8-2.03a1 1 0 0 0-1.18 0l-2.8 2.03c-.78.57-1.84-.2-1.54-1.12l1.07-3.29a1 1 0 0 0-.36-1.12L2.98 8.72c-.78-.57-.38-1.81.59-1.81h3.46a1 1 0 0 0 .95-.69l1.07-3.29Z" />
                  </svg>
                </dd>
                <p class="truncate text-xs text-slate-500">{{ profile.rating.count }} ulasan</p>
              </button>
              <div class="min-w-0 rounded-2xl bg-white/[0.04] p-3 ring-1 ring-white/[0.08] sm:p-4">
                <dt class="text-xs text-slate-400">Produk</dt>
                <dd class="tabular-price mt-1 text-xl font-extrabold sm:text-2xl">{{ profile.stats.products }}</dd>
                <p class="truncate text-xs text-slate-500">sedang dijual</p>
              </div>
              <div class="min-w-0 rounded-2xl bg-white/[0.04] p-3 ring-1 ring-white/[0.08] sm:p-4">
                <dt class="text-xs text-slate-400">Terjual</dt>
                <dd class="tabular-price mt-1 text-xl font-extrabold sm:text-2xl">{{ profile.stats.sold }}</dd>
                <p class="truncate text-xs text-slate-500">barang</p>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section class="relative mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div ref="listTop" aria-hidden="true"></div>
        <div
          class="sticky top-14 z-20 -mx-4 mb-5 mt-4 bg-[#0b1220]/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
        >
          <SegmentedTabs v-model="tab" :options="tabs" />
        </div>

        <Transition name="swap" mode="out-in">
          <div v-if="tab === 'produk'" key="produk" class="grid gap-6 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-8">
            <aside class="min-w-0 lg:sticky lg:top-[8.5rem] lg:self-start">
              <p class="mb-2 hidden text-sm font-semibold text-slate-300 lg:block">Kategori</p>
              <div class="hide-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
                <button
                  @click="category = null"
                  class="flex flex-shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 py-2 text-left text-sm ring-1 transition-colors"
                  :class="category === null ? 'bg-white/10 text-white ring-white/15' : 'text-slate-400 ring-white/[0.06] hover:bg-white/5 hover:text-slate-200 lg:ring-transparent'"
                >
                  Semua
                  <span class="text-xs tabular-nums text-slate-500">{{ profile?.stats.products ?? "" }}</span>
                </button>
                <button
                  v-for="c in profile?.categories || []"
                  :key="c.category"
                  @click="category = c.category"
                  class="flex flex-shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 py-2 text-left text-sm ring-1 transition-colors"
                  :class="category === c.category ? 'bg-white/10 text-white ring-white/15' : 'text-slate-400 ring-white/[0.06] hover:bg-white/5 hover:text-slate-200 lg:ring-transparent'"
                >
                  {{ c.category }}
                  <span class="text-xs tabular-nums text-slate-500">{{ c.total }}</span>
                </button>
              </div>
            </aside>

            <div class="min-w-0">
              <div class="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <SegmentedTabs v-model="sort" :options="sortOptions" size="sm" />
                <input
                  v-model="search"
                  type="search"
                  placeholder="Cari di toko ini"
                  class="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none md:w-56"
                />
              </div>

              <div v-if="loadingProducts && !products.length" class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                <div v-for="i in 6" :key="i" class="aspect-[3/4] animate-pulse rounded-[22px] bg-slate-900/60"></div>
              </div>

              <div v-else-if="!products.length" class="rounded-[22px] border border-white/[0.08] bg-slate-900/60 p-10 text-center">
                <p class="font-semibold">Tidak ada produk yang cocok</p>
                <p class="mt-1 text-sm text-slate-400">Coba kategori lain atau ubah kata kunci.</p>
              </div>

              <div
                v-else
                :key="`products-${productListVersion}`"
                v-stagger="productListVersion > 1 ? 'quick' : 'full'"
                class="grid grid-cols-2 gap-3 transition-opacity duration-200 sm:gap-4 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3"
                :class="loadingProducts ? 'pointer-events-none opacity-60' : ''"
              >
                <ProductCard v-for="product in products" :key="product.id" :product="product" />
              </div>

              <div v-if="productMeta.last_page > 1" class="mt-8">
                <Pagination
                  :perPage="PRODUCTS_PER_PAGE"
                  :maxPage="productMeta.last_page"
                  :initialPage="productPage"
                  @page-changed="goProductPage"
                />
              </div>
            </div>
          </div>

          <div v-else key="ulasan" class="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
            <aside class="lg:sticky lg:top-[8.5rem] lg:self-start">
              <div class="flex items-center gap-5 rounded-[22px] border border-white/[0.08] bg-slate-900/60 p-5 lg:block lg:p-6">
                <div class="flex-shrink-0">
                  <p class="tabular-price text-4xl font-extrabold lg:text-5xl">
                    {{ profile?.rating.average ? profile.rating.average.toFixed(1) : "—" }}
                  </p>
                  <p class="mt-1 text-xs text-slate-400 lg:text-sm">{{ profile?.rating.count ?? 0 }} ulasan</p>
                </div>
                <div class="min-w-0 flex-1 space-y-1.5 lg:mt-5 lg:space-y-2">
                  <div v-for="row in distributionRows" :key="row.star" class="flex items-center gap-2 text-xs">
                    <span class="w-3 text-slate-400">{{ row.star }}</span>
                    <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06] lg:h-2">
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

              <div v-else-if="!reviews.length" class="rounded-[22px] border border-white/[0.08] bg-slate-900/60 p-10 text-center">
                <p class="font-semibold">Belum ada ulasan</p>
                <p class="mt-1 text-sm text-slate-400">Ulasan muncul setelah pembeli menyelesaikan pesanan.</p>
              </div>

              <div
                v-else
                :key="`reviews-${reviewListVersion}`"
                v-stagger="reviewListVersion > 1 ? 'quick' : 'full'"
                class="space-y-3 transition-opacity duration-200"
                :class="loadingReviews ? 'pointer-events-none opacity-60' : ''"
              >
                <article
                  v-for="review in reviews"
                  :key="review.id"
                  class="rounded-[22px] border border-white/[0.08] bg-slate-900/60 p-4 sm:p-5"
                >
                  <header class="flex items-start justify-between gap-3">
                    <div class="flex min-w-0 items-center gap-3">
                      <img v-if="review.user.image" :src="review.user.image" alt="" class="h-9 w-9 flex-shrink-0 rounded-full object-cover" />
                      <span v-else class="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-white/10 text-sm font-bold">
                        {{ (review.user.name || "?").charAt(0) }}
                      </span>
                      <div class="min-w-0">
                        <p class="truncate text-sm font-semibold">{{ review.user.name }}</p>
                        <p class="text-xs text-slate-500">{{ formatReviewDate(review.created_at) }}</p>
                      </div>
                    </div>
                    <div class="flex flex-shrink-0 gap-0.5" :aria-label="`${review.rating} dari 5 bintang`">
                      <svg
                        v-for="i in 5"
                        :key="i"
                        class="h-3.5 w-3.5 sm:h-4 sm:w-4"
                        :class="i <= review.rating ? 'text-amber-400' : 'text-slate-700'"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.07 3.29a1 1 0 0 0 .95.69h3.46c.97 0 1.37 1.24.59 1.81l-2.8 2.03a1 1 0 0 0-.36 1.12l1.07 3.3c.3.91-.76 1.68-1.54 1.11l-2.8-2.03a1 1 0 0 0-1.18 0l-2.8 2.03c-.78.57-1.84-.2-1.54-1.12l1.07-3.29a1 1 0 0 0-.36-1.12L2.98 8.72c-.78-.57-.38-1.81.59-1.81h3.46a1 1 0 0 0 .95-.69l1.07-3.29Z" />
                      </svg>
                    </div>
                  </header>

                  <p v-if="review.comment" class="mt-3 break-words text-sm text-slate-200 sm:text-base">{{ review.comment }}</p>
                  <img
                    v-if="review.image"
                    :src="review.image"
                    alt="Foto ulasan"
                    loading="lazy"
                    class="mt-3 h-24 w-24 rounded-xl object-cover ring-1 ring-white/10 sm:h-28 sm:w-28"
                  />

                  <NuxtLink
                    v-if="review.product.id"
                    :to="`/produk/${review.product.id}`"
                    class="mt-4 flex items-center gap-3 rounded-xl bg-white/[0.03] p-2 ring-1 ring-white/[0.06] transition-colors hover:bg-white/[0.07]"
                  >
                    <img :src="review.product.image1" alt="" loading="lazy" class="h-10 w-10 flex-shrink-0 rounded-lg object-cover" />
                    <span class="truncate text-sm text-slate-300">{{ review.product.name }}</span>
                  </NuxtLink>
                </article>
              </div>

              <div v-if="reviewMeta.last_page > 1" class="mt-8">
                <Pagination
                  :perPage="REVIEWS_PER_PAGE"
                  :maxPage="reviewMeta.last_page"
                  :initialPage="reviewPage"
                  @page-changed="goReviewPage"
                />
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
  animation: avatar-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) 0.1s both;
}
@keyframes avatar-pop {
  from {
    opacity: 0;
    scale: 0.75;
  }
}
@media (prefers-reduced-motion: reduce) {
  .banner-glow,
  .avatar-pop {
    animation: none;
  }
}
</style>
