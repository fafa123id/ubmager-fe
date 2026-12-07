<script setup>
const route = useRoute()
const { user, logout: doLogout } = useAuth()
const { count: cartCount, fetchCount, reset: resetCart } = useCart()
const { bump } = useFlyToCart()

const mounted = ref(false)
const isOpen = ref(false)
const accountOpen = ref(false)
const scrolled = ref(false)
const catching = ref(false)
const linksEl = ref(null)
const indicator = reactive({ left: 0, width: 0, visible: false })

const isSeller = computed(() => Number(user.value?.data?.role_id) === 1)

const links = computed(() => {
  const base = [
    { to: "/", label: "Beranda" },
    { to: "/produk", label: "Produk" },
  ]
  if (!mounted.value || !user.value) return base
  base.push({ to: "/history", label: "Pesanan" }, { to: "/nego", label: "Nego" })
  base.push(isSeller.value ? { to: "/seller", label: "Seller Center" } : { to: "/mitra", label: "Jadi Mitra" })
  return base
})

const isActive = (to) => (to === "/" ? route.path === "/" : route.path.startsWith(to))

const moveIndicator = () => {
  const list = linksEl.value
  if (!list) return
  const active = list.querySelector("[data-active='true']")
  if (!active) {
    indicator.visible = false
    return
  }
  indicator.left = active.offsetLeft
  indicator.width = active.offsetWidth
  indicator.visible = true
}

const onScroll = () => {
  scrolled.value = window.scrollY > 8
}

const onDocClick = (e) => {
  if (!e.target.closest?.("[data-account-menu]")) accountOpen.value = false
}

const logout = async () => {
  accountOpen.value = false
  isOpen.value = false
  await doLogout()
  if (route.meta.middleware?.includes?.("auth") || route.meta.middleware === "auth") {
    navigateTo("/")
  }
}

watch(
  () => user.value?.data?.id,
  (id) => {
    if (id) fetchCount()
    else resetCart()
  },
  { immediate: true }
)

watch(bump, () => {
  catching.value = false
  requestAnimationFrame(() => {
    catching.value = true
    setTimeout(() => (catching.value = false), 700)
  })
})

watch(
  () => [route.path, links.value.length],
  async () => {
    isOpen.value = false
    accountOpen.value = false
    await nextTick()
    moveIndicator()
  }
)

onMounted(async () => {
  mounted.value = true
  onScroll()
  window.addEventListener("scroll", onScroll, { passive: true })
  window.addEventListener("resize", moveIndicator)
  document.addEventListener("click", onDocClick)
  await nextTick()
  moveIndicator()
  document.fonts?.ready.then(moveIndicator)
})

onBeforeUnmount(() => {
  window.removeEventListener("scroll", onScroll)
  window.removeEventListener("resize", moveIndicator)
  document.removeEventListener("click", onDocClick)
})
</script>

<template>
  <header class="sticky top-0 z-50">
    <div
      class="border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300"
      :class="
        scrolled || isOpen
          ? 'border-white/10 bg-slate-950/80 shadow-[0_10px_30px_-18px_rgba(0,0,0,.8)] backdrop-blur-xl'
          : 'border-transparent bg-slate-950/30 backdrop-blur-md'
      "
    >
      <nav
        class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 text-slate-100 transition-[height] duration-300 sm:px-6 lg:px-8"
        :class="scrolled ? 'h-14' : 'h-16'"
      >
        <NuxtLink to="/" class="group flex items-center gap-2.5" aria-label="UBMager beranda">
          <span
            class="relative grid h-8 w-8 place-items-center overflow-hidden rounded-[10px] bg-gradient-to-br from-sky-500 to-indigo-600 ring-1 ring-white/20 transition-transform duration-500 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover:rotate-[-8deg] group-hover:scale-105"
          >
            <span class="text-[13px] font-extrabold tracking-tight text-white">U</span>
          </span>
          <span class="text-[15px] font-bold tracking-tight">UBMager</span>
        </NuxtLink>

        <ul ref="linksEl" class="relative hidden items-center md:flex">
          <span
            class="pointer-events-none absolute inset-y-1 rounded-xl bg-white/[0.07] ring-1 ring-white/10 transition-[left,width,opacity] duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
            :style="{ left: `${indicator.left}px`, width: `${indicator.width}px`, opacity: indicator.visible ? 1 : 0 }"
          ></span>
          <li v-for="l in links" :key="l.to">
            <NuxtLink
              :to="l.to"
              :data-active="isActive(l.to)"
              class="relative z-10 block rounded-xl px-3.5 py-2 text-sm font-medium transition-colors duration-200"
              :class="isActive(l.to) ? 'text-white' : 'text-slate-400 hover:text-slate-100'"
            >
              {{ l.label }}
            </NuxtLink>
          </li>
        </ul>

        <div class="flex items-center gap-2">
          <ClientOnly>
            <NuxtLink
              v-if="user"
              to="/cart"
              data-cart-target
              class="relative grid h-10 w-10 place-items-center rounded-xl text-slate-200 ring-1 transition-colors"
              :class="isActive('/cart') ? 'bg-white/10 ring-white/15 text-white' : 'bg-white/[0.04] ring-white/10 hover:bg-white/10'"
              aria-label="Keranjang"
            >
              <span v-if="catching" class="cart-ripple pointer-events-none absolute inset-0 rounded-xl bg-sky-400/40"></span>
              <svg :class="{ 'cart-catch': catching }" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 4h2.2l2.1 10.2a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.2L20 8H6.1" />
                <circle cx="9.5" cy="19.5" r="1.3" />
                <circle cx="16.5" cy="19.5" r="1.3" />
              </svg>
              <span
                v-if="cartCount > 0"
                class="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-slate-950"
              >
                <Transition name="badge-flip">
                  <span :key="cartCount">{{ cartCount > 99 ? "99+" : cartCount }}</span>
                </Transition>
              </span>
            </NuxtLink>

            <div v-if="user" class="relative hidden md:block" data-account-menu>
              <button
                @click="accountOpen = !accountOpen"
                class="flex items-center gap-2 rounded-xl py-1 pl-1 pr-2.5 ring-1 ring-white/10 transition-colors hover:bg-white/10"
                :class="accountOpen ? 'bg-white/10' : 'bg-white/[0.04]'"
                :aria-expanded="accountOpen"
                aria-haspopup="menu"
              >
                <img :src="user?.data?.image || '/default-avatar.png'" alt="" class="h-8 w-8 rounded-lg object-cover" />
                <svg class="h-3.5 w-3.5 text-slate-400 transition-transform duration-300" :class="accountOpen ? 'rotate-180' : ''" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </button>
              <Transition name="pop">
                <div
                  v-if="accountOpen"
                  role="menu"
                  class="absolute right-0 mt-2 w-60 origin-top-right overflow-hidden rounded-2xl border border-white/10 bg-slate-900/95 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl"
                >
                  <div class="px-3 py-2.5">
                    <p class="truncate text-sm font-semibold text-slate-100">{{ user?.data?.name }}</p>
                    <p class="truncate text-xs text-slate-400">{{ user?.data?.email }}</p>
                  </div>
                  <div class="my-1 h-px bg-white/10"></div>
                  <NuxtLink to="/profile" role="menuitem" class="block rounded-xl px-3 py-2 text-sm text-slate-200 transition-colors hover:bg-white/10">Profil</NuxtLink>
                  <NuxtLink to="/history" role="menuitem" class="block rounded-xl px-3 py-2 text-sm text-slate-200 transition-colors hover:bg-white/10">Pesanan saya</NuxtLink>
                  <NuxtLink :to="isSeller ? '/seller' : '/mitra'" role="menuitem" class="block rounded-xl px-3 py-2 text-sm text-slate-200 transition-colors hover:bg-white/10">
                    {{ isSeller ? "Seller Center" : "Daftar jadi mitra" }}
                  </NuxtLink>
                  <div class="my-1 h-px bg-white/10"></div>
                  <button @click="logout" role="menuitem" class="block w-full rounded-xl px-3 py-2 text-left text-sm text-red-300 transition-colors hover:bg-red-500/10">Keluar</button>
                </div>
              </Transition>
            </div>

            <NuxtLink
              v-else-if="!user"
              to="/auth/login"
              class="hidden rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-sky-100 md:inline-flex"
            >
              Masuk
            </NuxtLink>

            <template #fallback>
              <div class="hidden h-10 w-24 animate-pulse rounded-xl bg-white/5 md:block"></div>
            </template>
          </ClientOnly>

          <button
            class="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.04] ring-1 ring-white/10 transition-colors hover:bg-white/10 md:hidden"
            @click="isOpen = !isOpen"
            :aria-expanded="isOpen"
            :aria-label="isOpen ? 'Tutup menu' : 'Buka menu'"
          >
            <span class="relative block h-3 w-4">
              <span class="absolute left-0 h-0.5 w-4 rounded-full bg-slate-100 transition-all duration-300" :class="isOpen ? 'top-[5px] rotate-45' : 'top-0'"></span>
              <span class="absolute left-0 top-[5px] h-0.5 w-4 rounded-full bg-slate-100 transition-opacity duration-200" :class="isOpen ? 'opacity-0' : ''"></span>
              <span class="absolute left-0 h-0.5 w-4 rounded-full bg-slate-100 transition-all duration-300" :class="isOpen ? 'top-[5px] -rotate-45' : 'top-[10px]'"></span>
            </span>
          </button>
        </div>
      </nav>

      <Transition name="pop">
        <div v-if="isOpen" class="border-t border-white/10 md:hidden">
          <div v-stagger class="mx-auto grid max-w-7xl gap-1 px-4 py-3">
            <NuxtLink
              v-for="l in links"
              :key="l.to"
              :to="l.to"
              class="rounded-xl px-4 py-3 text-sm font-medium transition-colors"
              :class="isActive(l.to) ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5'"
            >
              {{ l.label }}
            </NuxtLink>
            <ClientOnly>
              <div v-if="user" class="mt-2 flex items-center gap-3 rounded-xl bg-white/[0.04] p-2 ring-1 ring-white/10">
                <NuxtLink to="/profile" class="flex min-w-0 flex-1 items-center gap-3">
                  <img :src="user?.data?.image || '/default-avatar.png'" alt="" class="h-9 w-9 rounded-lg object-cover" />
                  <span class="truncate text-sm font-semibold">{{ user?.data?.name }}</span>
                </NuxtLink>
                <button @click="logout" class="rounded-lg px-3 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/10">Keluar</button>
              </div>
              <NuxtLink v-else to="/auth/login" class="mt-2 rounded-xl bg-white px-4 py-3 text-center text-sm font-semibold text-slate-900">
                Masuk
              </NuxtLink>
            </ClientOnly>
          </div>
        </div>
      </Transition>
    </div>
  </header>
</template>
