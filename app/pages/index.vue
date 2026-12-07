<script setup>
const topCategories = ref([]);
const topProducts = ref([]);
const loadingState = ref(true);
const { user } = useAuth();
const { formatPrice } = useFormat();

const steps = [
  { title: "Cari", text: "Telusuri barang dan jasa dari mahasiswa lain, filter per kategori." },
  { title: "Masukkan keranjang", text: "Kumpulkan produk dari beberapa penjual sekaligus." },
  { title: "Bayar sekali", text: "Satu pembayaran via Midtrans untuk semua isi keranjang." },
  { title: "Terima & ulas", text: "Konfirmasi pesanan sampai, lalu beri rating ke penjual." },
];

onMounted(async () => {
  try {
    const res = await useAnalytics().fetchProductAnalytics();
    topCategories.value = res?.top_categories || [];
    topProducts.value = res?.top_products || [];
  } finally {
    loadingState.value = false;
  }
});
</script>

<template>
  <main class="relative overflow-hidden text-slate-100">
    <PageBackground />

    <section class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <div>
          <h1 class="reveal text-5xl font-extrabold leading-[1.02] sm:text-7xl">
            Jual-beli antar mahasiswa, tanpa ribet.
          </h1>
          <p class="reveal mt-6 max-w-lg text-lg text-slate-400" data-delay="90">
            Makanan, buku, merchandise, sampai jasa desain dan jastip. Kumpulkan di keranjang, bayar sekali, pantau sampai pesanan diterima.
          </p>
          <div class="reveal mt-9 flex flex-wrap gap-3" data-delay="160">
            <NuxtLink
              to="/produk"
              class="inline-flex items-center rounded-2xl bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-sky-100"
            >
              Mulai belanja
            </NuxtLink>
            <NuxtLink
              to="/mitra"
              class="inline-flex items-center rounded-2xl px-6 py-3.5 text-sm font-semibold text-slate-100 ring-1 ring-white/15 transition-colors hover:bg-white/[0.06]"
            >
              Jualan di UBMager
            </NuxtLink>
          </div>
        </div>

        <div class="reveal relative" data-delay="120">
          <div class="rounded-[28px] border border-white/[0.08] bg-slate-900/60 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl">
            <div class="mb-4 flex items-baseline justify-between">
              <h2 class="text-lg font-bold">Paling banyak diulas</h2>
              <NuxtLink to="/produk" class="text-sm text-slate-400 transition-colors hover:text-white">Lihat semua</NuxtLink>
            </div>

            <div v-if="loadingState" class="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div v-for="i in 6" :key="i" class="aspect-[4/5] animate-pulse rounded-2xl bg-white/[0.04]"></div>
            </div>
            <p v-else-if="!topProducts.length" class="py-16 text-center text-sm text-slate-400">
              Belum ada produk yang diulas.
            </p>
            <ol v-else v-stagger class="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <li v-for="(product, idx) in topProducts" :key="product.id">
                <NuxtLink
                  :to="`/produk/${product.id}`"
                  class="group block overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.06] transition-colors hover:bg-white/[0.07]"
                >
                  <div class="relative aspect-square overflow-hidden">
                    <img
                      :src="product.image1"
                      :alt="product.name"
                      class="h-full w-full object-cover transition-[scale] duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-110"
                    />
                    <span class="absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-slate-950/75 text-[11px] font-bold text-white backdrop-blur">
                      {{ idx + 1 }}
                    </span>
                  </div>
                  <div class="p-2.5">
                    <p class="truncate text-xs font-semibold text-slate-100">{{ product.name }}</p>
                    <p class="tabular-price mt-0.5 text-sm font-bold text-sky-300">{{ formatPrice(product.price) }}</p>
                  </div>
                </NuxtLink>
              </li>
            </ol>
          </div>
          <div class="pointer-events-none absolute -right-10 -top-10 -z-10 h-40 w-40 rounded-full bg-sky-500/25 blur-3xl"></div>
          <div class="pointer-events-none absolute -bottom-12 -left-10 -z-10 h-40 w-40 rounded-full bg-indigo-500/25 blur-3xl"></div>
        </div>
      </div>
    </section>

    <section class="reveal relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <h2 class="max-w-xl text-3xl font-extrabold sm:text-4xl">Dari keranjang sampai barang di tangan</h2>
      <div class="relative mt-12">
        <div class="absolute left-0 right-0 top-[19px] hidden h-px bg-white/10 md:block"></div>
        <div class="step-line absolute left-0 right-0 top-[19px] hidden h-px bg-gradient-to-r from-sky-400 to-indigo-500 md:block"></div>
        <ol class="grid gap-10 md:grid-cols-4 md:gap-6">
          <li v-for="(step, i) in steps" :key="step.title" class="step relative" :style="{ '--d': `${i * 160 + 250}ms` }">
            <span class="relative z-10 grid h-10 w-10 place-items-center rounded-full bg-slate-950 text-sm font-bold text-white ring-1 ring-white/20">
              {{ i + 1 }}
            </span>
            <h3 class="mt-5 text-lg font-bold">{{ step.title }}</h3>
            <p class="mt-2 text-sm text-slate-400">{{ step.text }}</p>
          </li>
        </ol>
      </div>
    </section>

    <section class="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div class="reveal flex flex-wrap items-end justify-between gap-4">
        <h2 class="text-3xl font-extrabold sm:text-4xl">Kategori yang sering dicari</h2>
        <NuxtLink to="/produk" class="text-sm font-semibold text-slate-300 transition-colors hover:text-white">Semua produk</NuxtLink>
      </div>
      <div v-if="loadingState" class="mt-8 flex flex-wrap gap-3">
        <div v-for="i in 8" :key="i" class="h-14 w-40 animate-pulse rounded-2xl bg-white/[0.04]"></div>
      </div>
      <div v-else v-stagger class="mt-8 flex flex-wrap gap-3">
        <NuxtLink
          v-for="k in topCategories"
          :key="k.category"
          :to="`/produk?category=${encodeURIComponent(k.category)}`"
          class="group flex items-center gap-3 rounded-2xl bg-white/[0.04] py-3 pl-5 pr-3 ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.08] hover:ring-white/20"
        >
          <span class="font-semibold">{{ k.category }}</span>
          <span class="rounded-full bg-white/10 px-2 py-0.5 text-xs tabular-nums text-slate-300 transition-colors group-hover:bg-sky-400/20 group-hover:text-sky-200">
            {{ k.total }}
          </span>
        </NuxtLink>
      </div>
    </section>

    <section id="mitra" class="relative mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8">
      <div class="reveal relative overflow-hidden rounded-[32px] border border-white/[0.08] bg-gradient-to-br from-sky-500/[0.12] via-slate-900/70 to-indigo-600/[0.18] p-8 sm:p-12">
        <div class="max-w-xl">
          <h2 class="text-3xl font-extrabold sm:text-5xl">Punya barang atau keahlian? Jual di sini.</h2>
          <p class="mt-4 text-slate-300">
            Daftar sebagai mitra dalam beberapa menit. Kelola produk, pesanan, dan tawaran harga dari satu tempat.
          </p>
          <NuxtLink
            :to="user ? '/mitra' : '/auth/login?next=/mitra'"
            class="mt-8 inline-flex items-center rounded-2xl bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-sky-100"
          >
            Daftar jadi mitra
          </NuxtLink>
        </div>
        <div class="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/30 blur-3xl"></div>
      </div>
    </section>

    <footer class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] px-4 py-8 text-sm text-slate-500 sm:px-6 lg:px-8">
      <span>© {{ new Date().getFullYear() }} UBMager</span>
      <div class="flex gap-6">
        <NuxtLink to="/kebijakan-privasi" class="transition-colors hover:text-slate-200">Privasi</NuxtLink>
        <NuxtLink to="/syarat-ketentuan" class="transition-colors hover:text-slate-200">Syarat & ketentuan</NuxtLink>
      </div>
    </footer>
  </main>
</template>

<style scoped>
.step-line {
  scale: 0 1;
  transform-origin: left;
  transition: scale 1.4s cubic-bezier(0.22, 1, 0.36, 1) 0.2s;
}
.reveal-in .step-line {
  scale: 1 1;
}
.step {
  opacity: 0;
  translate: 0 10px;
  transition:
    opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--d),
    translate 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--d);
}
.reveal-in .step {
  opacity: 1;
  translate: 0 0;
}
@media (prefers-reduced-motion: reduce) {
  .step-line {
    scale: 1 1;
  }
  .step {
    opacity: 1;
    translate: none;
  }
}
</style>
