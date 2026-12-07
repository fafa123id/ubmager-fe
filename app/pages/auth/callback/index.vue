<script setup>
definePageMeta({
  middleware: "guest",
});

const route = useRoute();
const { fetchUser } = useAuth();
const failed = ref(false);

onMounted(async () => {
  const user = await fetchUser();

  if (!user) {
    failed.value = true;
    setTimeout(() => {
      navigateTo(
        `/auth/login?error=${encodeURIComponent("Sesi login tidak ditemukan, silakan masuk lagi.")}`,
        { replace: true }
      );
    }, 1200);
    return;
  }

  const next = typeof route.query.next === "string" && route.query.next.startsWith("/") ? route.query.next : "/";
  navigateTo(next, { replace: true });
});
</script>

<template>
  <div class="relative grid min-h-dvh place-items-center overflow-hidden px-4 text-slate-100">
    <PageBackground />
    <div class="reveal flex flex-col items-center text-center">
      <span
        class="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 ring-1 ring-white/20"
        :class="failed ? '' : 'animate-[spin_1.6s_cubic-bezier(.5,0,.5,1)_infinite]'"
      >
        <span class="text-xl font-extrabold">U</span>
      </span>
      <p class="mt-6 text-lg font-semibold">{{ failed ? "Login belum berhasil" : "Menyiapkan akunmu" }}</p>
      <p class="mt-1 text-sm text-slate-400">
        {{ failed ? "Mengarahkan ke halaman masuk..." : "Sebentar, sedang memeriksa sesi login." }}
      </p>
    </div>
  </div>
</template>
