<script setup>
import { ref, onMounted, onUnmounted } from "vue";

definePageMeta({
  layout: "default",
});
const filterinput = ref("");
const {
  products,
  loading,
  error,
  maxPage,
  currentPage,
  initialize,
  fetchProducts,
  fetchMaxPage,
} = useProduct();
const {categories} = useProductFilter();
const { getFilterParams, resetFilters } = useProductFilter();

const refetchWithFilters = async () => {
  try {
    const filterParams = getFilterParams();

    await Promise.all([
      fetchMaxPage(10, filterParams),
      fetchProducts(1, 10, filterParams),
    ]);
  } catch (err) {
    console.error("Failed to refetch with filters:", err);
  }
};

const handlePageChange = async (newPage) => {
  try {
    const filterParams = getFilterParams();
    await fetchProducts(newPage, 10, filterParams);
  } catch (err) {
    console.error("Failed to fetch products:", err);
  }
};

const handleFilterChange = async () => {
  await refetchWithFilters();
};

const handleSearchChange = async () => {
  await refetchWithFilters();
};

const handleResetFilters = async () => {
  try {
    await resetFilters();
    await refetchWithFilters();
  } catch (err) {
    console.error("Failed to reset filters:", err);
  }
};

const handleViewProduct = (productId) => {
  navigateTo(`/produk/${productId}`);
};


const handleFavoritesViewProduct = (productId) => {
  navigateTo(`/produk/${productId}`);
};


onMounted(async () => {
  const route = useRoute();
  const router = useRouter();
  let category = route.query.category ?? "all";
  if (category) {
    router.replace({ query: {} });
  }
  filterinput.value = category;
  try {
    await initialize(1, 10, {}, "all", category);
  } catch (err) {
    console.error("Failed to initialize products:", err);
  }
});

onUnmounted(() => {
  resetFilters();
});
</script>

<template>
  <div class="relative min-h-dvh text-slate-100 overflow-hidden">
    <PageBackground />

    <!-- Header Section -->
    <section class="relative mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
      <div class="reveal max-w-3xl pb-10 pt-6">
        <h1 class="text-4xl font-extrabold sm:text-6xl">Barang dan jasa dari sesama mahasiswa</h1>
        <p class="mt-4 max-w-xl text-lg text-slate-400">
          Cari buku, makanan, merchandise, sampai jasa desain. Tambahkan ke keranjang, lalu bayar sekali untuk semuanya.
        </p>
      </div>
    </section>

    <!-- Favorites Section - Reusable Component -->
    <ProductFavorites
      :perPage="5"
      @view-product="handleFavoritesViewProduct"
    />

    <!-- Main Content -->
    <section class="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="mb-8">
        <ProductSearch @search-changed="handleSearchChange" />
      </div>
      <div class="grid gap-8 lg:grid-cols-4">
        <!-- Filter Sidebar -->
        <div class="lg:col-span-1">
          <div
            class="reveal sticky top-24 rounded-[22px] border border-white/[0.08] bg-slate-900/60 p-6 backdrop-blur-xl"
          >
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-lg font-bold text-slate-100">Filter</h2>
              <button
                @click="handleResetFilters"
                class="text-xs font-semibold text-sky-400 hover:text-sky-300 transition-colors"
              >
                Reset
              </button>
            </div>

            <!-- Filter Component -->
            <ProductFilterButton :input="filterinput" @filter-changed="handleFilterChange" />
          </div>
        </div>

        <!-- Products Section -->
        <div id="products-section" class="lg:col-span-3 space-y-8">
          <!-- Loading State -->
          <div
            v-if="loading && products.length === 0"
            class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
          >
            <div
              v-for="i in 6"
              :key="i"
              class="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-xl"
            >
              <div
                class="mb-4 aspect-square w-full rounded-xl bg-slate-800/50 animate-pulse"
              ></div>
              <div
                class="h-3 w-2/3 rounded bg-slate-700/50 mb-2 animate-pulse"
              ></div>
              <div
                class="h-3 w-1/3 rounded bg-slate-700/50 mb-3 animate-pulse"
              ></div>
              <div
                class="h-3 w-full rounded bg-slate-700/50 animate-pulse"
              ></div>
            </div>
          </div>

          <!-- Error State -->
          <div
            v-else-if="error && products.length === 0"
            class="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center"
          >
            <svg
              class="h-12 w-12 mx-auto mb-3 text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p class="text-red-300">{{ error }}</p>
          </div>

          <!-- Products Grid -->
          <div
            v-else-if="products.length > 0"
            :key="`page-${currentPage}`"
            v-stagger
            class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
          >
            <ProductCard
              v-for="product in products"
              :key="product.id"
              :product="product"
              @view-details="handleViewProduct"
            />
          </div>

          <!-- Empty State -->
          <div
            v-else
            class="rounded-2xl border border-white/10 bg-slate-900/60 p-12 text-center backdrop-blur-xl"
          >
            <svg
              class="h-16 w-16 mx-auto mb-4 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.5"
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
            <h3 class="text-lg font-semibold text-slate-200 mb-2">
              Tidak ada produk
            </h3>
            <p class="text-slate-400">
              Belum ada produk yang sesuai dengan pencarian atau filter Anda.
            </p>
          </div>

          <!-- Pagination -->
          <div v-if="products.length > 0" class="flex justify-center pt-4">
            <Pagination
              :perPage="10"
              :maxPage="maxPage"
              :initialPage="currentPage"
              @page-changed="handlePageChange"
            />
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
