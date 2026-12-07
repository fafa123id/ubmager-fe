<script setup>
import { useAuth } from "~/composables/useAuth"

const isOpen = ref(false)
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})
const route = useRoute()
const { user } = useAuth()
const { count: cartCount, fetchCount, reset: resetCart } = useCart()

const links = computed(() => {
  const base = [
    { to: "/", label: "Beranda" },
    { to: "/produk", label: "Produk" },
    { to: "/history", label: "Pesanan" },
  ]
  if (!mounted.value || !user.value) return base
  base.push({ to: "/nego", label: "Nego" })
  if (Number(user.value?.data?.role_id) === 1) {
    base.push({ to: "/seller", label: "Seller Center" })
  } else {
    base.push({ to: "/mitra", label: "Jadi Mitra" })
  }
  return base
})

watch(
  () => user.value?.data?.id,
  (id) => {
    if (id) fetchCount()
    else resetCart()
  },
  { immediate: true }
)

const logout = async () => {
  await useAuth().logout()
  if (useRoute().meta.middleware?.includes('auth')) {
    navigateTo('/')
  }
}

const isActive = (to) => (to === "/" ? route.path === "/" : route.path.startsWith(to))
</script>

<template>
  <header class="sticky top-0 z-50">
    <div
      class="mx-auto px-4 py-3 sm:px-6 lg:px-8 border border-white/10 bg-slate-900/70 backdrop-blur-xl shadow-lg shadow-black/30"
    >
      <nav class="flex items-center justify-between gap-3 text-slate-100">
        <!-- Brand -->
        <NuxtLink to="/" class="group flex items-center gap-3">
          <span
            class="h-8 w-8 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 shadow ring-1 ring-white/20"
          ></span>
          <span class="text-sm font-semibold tracking-wide">UBMager</span>
        </NuxtLink>

        <!-- Desktop nav -->
        <ul class="hidden items-center gap-1 md:flex">
          <li v-for="l in links" :key="l.to">
            <NuxtLink
              :to="l.to"
              class="relative block rounded-xl px-3 py-2 text-sm font-medium transition text-slate-200 hover:bg-white/10"
              :class="isActive(l.to) ? 'text-white' : ''"
            >
              <span class="relative z-10">{{ l.label }}</span>
              <span
                v-if="isActive(l.to)"
                class="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br from-sky-500/15 to-indigo-600/15 ring-1 ring-white/15"
              />
            </NuxtLink>
          </li>
        </ul>

        <!-- CTA Desktop (client-only auth state) -->
        <ClientOnly>
          <template #default>
            <div v-if="!user" class="hidden items-center gap-2 md:flex">
              <NuxtLink
                to="/auth/login"
                class="group inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="currentColor">
                  <path
                    d="M10.828 11H3a1 1 0 1 0 0 2h7.828l-3.536 3.536a1 1 0 0 0 1.414 1.414l5.243-5.243a1 1 0 0 0 0-1.414L8.707 6.05a1 1 0 1 0-1.414 1.414L10.828 11Z"
                  />
                  <path
                    d="M21 4a1 1 0 0 0-1-1h-7a1 1 0 1 0 0 2h6v14h-6a1 1 0 1 0 0 2h7a1 1 0 0 0 1-1V4Z"
                  />
                </svg>
                Masuk
              </NuxtLink>
            </div>

            <div v-else class="hidden items-center gap-2 md:flex">
              <NuxtLink
                to="/cart"
                class="relative inline-flex items-center justify-center rounded-xl p-2.5 text-white ring-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                :class="
                  isActive('/cart')
                    ? 'bg-gradient-to-br from-sky-500/15 to-indigo-600/15 ring-white/15'
                    : 'bg-white/5 ring-white/10 hover:bg-white/10'
                "
                aria-label="Keranjang"
              >
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span
                  v-if="cartCount > 0"
                  class="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 px-1 text-[10px] font-bold ring-2 ring-slate-900"
                >
                  {{ cartCount > 99 ? "99+" : cartCount }}
                </span>
              </NuxtLink>
              <button
                @click="logout"
                class="group inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="currentColor">
                  <path
                    d="M10.828 11H3a1 1 0 1 0 0 2h7.828l-3.536 3.536a1 1 0 0 0 1.414 1.414l5.243-5.243a1 1 0 0 0 0-1.414L8.707 6.05a1 1 0 1 0-1.414 1.414L10.828 11Z"
                  />
                  <path
                    d="M21 4a1 1 0 0 0-1-1h-7a1 1 0 1 0 0 2h6v14h-6a1 1 0 1 0 0 2h7a1 1 0 0 0 1-1V4Z"
                  />
                </svg>
                Logout
              </button>
              <NuxtLink
                to="/profile"
                class="group inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                :class="
                  isActive('/profile')
                    ? 'bg-gradient-to-br from-sky-500/15 to-indigo-600/15 ring-1 ring-white/10'
                    : 'bg-white/5 hover:bg-white/10 ring-1 ring-white/5'
                "
              >
                <img
                  :src="user?.data?.image || '/default-avatar.png'"
                  alt="Avatar"
                  class="h-8 w-8 rounded-full object-cover"
                />
              </NuxtLink>
            </div>
          </template>

          <!-- Optional skeleton while loading di client -->
          <template #fallback>
            <div class="hidden items-center gap-2 md:flex">
              <div class="h-9 w-20 rounded-xl bg-white/10 animate-pulse" />
            </div>
          </template>
        </ClientOnly>

        <!-- Mobile toggle -->
        <button
          class="md:hidden inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 p-2 text-slate-100 transition hover:bg-white/10"
          @click="isOpen = !isOpen"
          aria-label="Toggle menu"
        >
          <h1>{{ isOpen ? "Tutup menu" : "Buka menu" }}</h1>
        </button>
      </nav>

      <!-- Mobile menu -->
      <transition name="pop">
        <div v-if="isOpen" class="mt-3 grid gap-2 text-slate-100 md:hidden">
          <!-- Links -->
          <NuxtLink
            v-for="l in links"
            :key="l.to"
            :to="l.to"
            class="rounded-2xl px-4 py-3 text-sm font-medium transition"
            :class="
              isActive(l.to)
                ? 'bg-gradient-to-br from-sky-500/15 to-indigo-600/15 ring-1 ring-white/10'
                : 'bg-white/5 hover:bg-white/10 ring-1 ring-white/5'
            "
            @click="isOpen = false"
          >
            {{ l.label }}
          </NuxtLink>

          <!-- Bagian auth mobile juga boleh di-ClientOnly, tapi risiko mismatch lebih kecil di sini -->
          <ClientOnly>
            <template #default>
              <NuxtLink
                v-if="!user"
                to="/auth/login"
                class="mt-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold text-white ring-1 ring-white/10 transition hover:bg-white/15"
                @click="isOpen = false"
              >
                Masuk
              </NuxtLink>

              <div v-else class="mt-1 flex items-center gap-3 rounded-2xl">
                <NuxtLink
                  to="/cart"
                  class="relative inline-flex items-center justify-center rounded-xl bg-white/5 p-2.5 ring-1 ring-white/10 transition hover:bg-white/10"
                  aria-label="Keranjang"
                  @click="isOpen = false"
                >
                  <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <span
                    v-if="cartCount > 0"
                    class="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 px-1 text-[10px] font-bold ring-2 ring-slate-900"
                  >
                    {{ cartCount > 99 ? "99+" : cartCount }}
                  </span>
                </NuxtLink>
                <button
                  @click="
                    logout();
                    isOpen = false;
                  "
                  class="flex-1 cursor-pointer rounded-xl bg-white/5 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/10 transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  Logout
                </button>

                <NuxtLink
                  to="/profile"
                  class="inline-flex items-center justify-center rounded-xl bg-white/5 p-1.5 ring-1 ring-white/10 transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  :class="
                    isActive('/profile')
                      ? 'bg-gradient-to-br from-sky-500/15 to-indigo-600/15 ring-1 ring-white/10'
                      : 'bg-white/5 hover:bg-white/10 ring-1 ring-white/5'
                  "
                  @click="isOpen = false"
                >
                  <img
                    :src="user?.data?.image || '/default-avatar.png'"
                    alt="Avatar"
                    class="h-9 w-9 rounded-full object-cover ring-1 ring-white/10"
                  />
                </NuxtLink>
              </div>
            </template>
          </ClientOnly>
        </div>
      </transition>
    </div>
  </header>
</template>
