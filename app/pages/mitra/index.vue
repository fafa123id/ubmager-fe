<script setup>
const { user } = useAuth();
const { eligibility, join } = useMitra();
const { apiError } = useFormat();

const steps = ["Kenalan", "Syarat", "Ketentuan", "Konfirmasi"];
const step = ref(0);
const status = ref(null);
const checking = ref(false);
const agreed = ref(false);
const joining = ref(false);
const joined = ref(false);

const isSeller = computed(() => Number(user.value?.data?.role_id) === 1 || status.value?.is_seller);

const benefits = [
  { title: "Jangkau komunitas kampus", text: "Produk dan jasamu tampil di katalog UBMager untuk mahasiswa." },
  { title: "Pembayaran aman", text: "Pembeli membayar lewat Midtrans, pesanan masuk otomatis ke Seller Center." },
  { title: "Fitur nego", text: "Terima atau tolak penawaran harga dari pembeli sesuai keinginanmu." },
  { title: "Rating penjual", text: "Bangun reputasi dari ulasan pembeli setelah pesanan selesai." },
];

const terms = [
  "Produk atau jasa yang dijual legal, milik sendiri, dan sesuai deskripsi.",
  "Memproses pesanan yang sudah dibayar dalam waktu yang wajar.",
  "Menjaga komunikasi yang sopan dengan pembeli.",
  "Tidak melakukan transaksi di luar platform untuk pesanan dari UBMager.",
  "UBMager berhak menonaktifkan produk atau akun mitra yang melanggar ketentuan.",
];

const requirementHelp = {
  email: "Tambahkan email di halaman profil.",
  verified: "Verifikasi email lewat halaman profil.",
  password: "Atur password di halaman profil (akun login Google perlu menambahkan password).",
  phone: "Isi nomor telepon di halaman profil.",
};

const checkEligibility = async () => {
  checking.value = true;
  try {
    status.value = await eligibility();
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal memeriksa syarat mitra"));
  } finally {
    checking.value = false;
  }
};

const next = async () => {
  if (step.value === 0) {
    if (!user.value) {
      useSwal().showInfo("Masuk dulu", "Silakan masuk untuk melanjutkan pendaftaran mitra.");
      return navigateTo("/auth/login?next=/mitra");
    }
    await checkEligibility();
  }
  if (step.value === 1 && !status.value?.eligible) return;
  if (step.value === 2 && !agreed.value) return;
  step.value = Math.min(step.value + 1, steps.length - 1);
};

const back = () => {
  step.value = Math.max(step.value - 1, 0);
};

const submit = async () => {
  joining.value = true;
  try {
    await join();
    joined.value = true;
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal mendaftar sebagai mitra"));
    if (err?.response?.status === 422) {
      step.value = 1;
      await checkEligibility();
    }
  } finally {
    joining.value = false;
  }
};

const canNext = computed(() => {
  if (step.value === 1) return !!status.value?.eligible;
  if (step.value === 2) return agreed.value;
  return true;
});
</script>

<template>
  <div class="relative min-h-dvh overflow-hidden text-slate-100">
    <PageBackground />

    <section class="relative mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div class="text-center">
        <h1 class="reveal text-4xl font-extrabold sm:text-6xl">Mulai jualan di UBMager</h1>
        <p class="reveal mx-auto mt-3 max-w-xl text-slate-400" data-delay="80">
          Jual produk atau jasa kamu ke komunitas kampus. Daftarnya cukup beberapa langkah.
        </p>
      </div>

      <div
        v-if="isSeller && !joined"
        class="mt-10 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-8 text-center backdrop-blur-xl"
      >
        <p class="text-lg font-semibold text-emerald-300">Kamu sudah terdaftar sebagai mitra</p>
        <p class="mt-1 text-sm text-slate-300">Kelola produk, pesanan, dan nego dari Seller Center.</p>
        <NuxtLink
          to="/seller"
          class="mt-5 inline-flex rounded-lg bg-gradient-to-r from-sky-500/90 to-indigo-600/90 px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:from-sky-500 hover:to-indigo-600"
        >
          Buka Seller Center
        </NuxtLink>
      </div>

      <div
        v-else-if="joined"
        class="mt-10 rounded-2xl border border-white/10 bg-slate-900/60 p-10 text-center backdrop-blur-xl"
      >
        <div
          class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 shadow ring-1 ring-white/20"
        >
          <svg class="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 class="mt-5 text-2xl font-bold">Selamat, kamu resmi jadi mitra!</h2>
        <p class="mt-2 text-slate-400">Langkah berikutnya: tambahkan produk pertamamu.</p>
        <NuxtLink
          to="/seller?tab=produk&new=1"
          class="mt-6 inline-flex rounded-lg bg-gradient-to-r from-sky-500/90 to-indigo-600/90 px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:from-sky-500 hover:to-indigo-600"
        >
          Tambah Produk Pertama
        </NuxtLink>
      </div>

      <template v-else>
        <ol class="reveal mt-10 grid grid-cols-4 gap-2" data-delay="140">
          <li v-for="(label, idx) in steps" :key="label" class="text-center">
            <div
              class="h-1.5 rounded-full transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)]"
              :class="idx <= step ? 'bg-gradient-to-r from-sky-500 to-indigo-600' : 'bg-white/10'"
            ></div>
            <p class="mt-2 text-xs font-medium" :class="idx <= step ? 'text-slate-200' : 'text-slate-500'">
              {{ idx + 1 }}. {{ label }}
            </p>
          </li>
        </ol>

        <div class="mt-6 rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl sm:p-8">
          <Transition name="swap" mode="out-in">
          <div v-if="step === 0" key="s0">
            <h2 class="text-xl font-semibold">Kenapa jadi mitra UBMager?</h2>
            <div v-stagger class="mt-5 grid gap-3 sm:grid-cols-2">
              <div v-for="b in benefits" :key="b.title" class="rounded-xl border border-white/10 bg-white/5 p-4">
                <p class="font-semibold text-slate-100">{{ b.title }}</p>
                <p class="mt-1 text-sm text-slate-400">{{ b.text }}</p>
              </div>
            </div>
          </div>

          <div v-else-if="step === 1" key="s1">
            <div class="flex items-center justify-between gap-3">
              <h2 class="text-xl font-semibold">Cek syarat akun</h2>
              <button
                @click="checkEligibility"
                :disabled="checking"
                class="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
              >
                {{ checking ? "Memeriksa..." : "Periksa ulang" }}
              </button>
            </div>
            <ul v-stagger class="mt-5 space-y-3">
              <li
                v-for="req in status?.requirements || []"
                :key="req.key"
                class="flex items-start gap-3 rounded-xl border p-4"
                :class="req.met ? 'border-emerald-400/30 bg-emerald-500/10' : 'border-amber-400/30 bg-amber-500/10'"
              >
                <span
                  class="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  :class="req.met ? 'bg-emerald-400 text-slate-900' : 'bg-amber-400 text-slate-900'"
                >
                  {{ req.met ? "✓" : "!" }}
                </span>
                <div class="flex-1">
                  <p class="font-semibold" :class="req.met ? 'text-emerald-300' : 'text-amber-300'">{{ req.label }}</p>
                  <p v-if="!req.met" class="text-sm text-slate-300">
                    {{ requirementHelp[req.key] }}
                    <NuxtLink to="/profile" class="font-semibold text-sky-400 underline hover:text-sky-300">Buka profil</NuxtLink>
                  </p>
                </div>
              </li>
            </ul>
            <p v-if="status && !status.eligible" class="mt-4 text-sm text-slate-400">
              Lengkapi syarat di atas, lalu tekan "Periksa ulang".
            </p>
          </div>

          <div v-else-if="step === 2" key="s2">
            <h2 class="text-xl font-semibold">Ketentuan mitra</h2>
            <ul class="mt-5 space-y-2">
              <li v-for="(t, i) in terms" :key="i" class="flex gap-3 text-sm text-slate-300">
                <span class="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-sky-400"></span>
                {{ t }}
              </li>
            </ul>
            <label class="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
              <input v-model="agreed" type="checkbox" class="mt-0.5 h-4 w-4 accent-sky-500" />
              <span class="text-sm text-slate-200">
                Saya sudah membaca dan menyetujui ketentuan mitra serta
                <NuxtLink to="/syarat-ketentuan" target="_blank" class="text-sky-400 underline">Syarat & Ketentuan</NuxtLink>
                UBMager.
              </span>
            </label>
          </div>

          <div v-else-if="step === 3" key="s3">
            <h2 class="text-xl font-semibold">Konfirmasi pendaftaran</h2>
            <div class="mt-5 space-y-2 rounded-xl border border-white/10 bg-white/5 p-4 text-sm">
              <div class="flex justify-between gap-3">
                <span class="text-slate-400">Nama</span>
                <span class="font-semibold">{{ user?.data?.name }}</span>
              </div>
              <div class="flex justify-between gap-3">
                <span class="text-slate-400">Email</span>
                <span class="font-semibold">{{ user?.data?.email }}</span>
              </div>
              <div class="flex justify-between gap-3">
                <span class="text-slate-400">Telepon</span>
                <span class="font-semibold">{{ user?.data?.phone }}</span>
              </div>
            </div>
            <p class="mt-4 text-sm text-slate-400">
              Setelah dikonfirmasi, akunmu langsung aktif sebagai mitra dan menu Seller Center akan muncul.
            </p>
          </div>

          </Transition>

          <div class="mt-8 flex gap-3">
            <button
              v-if="step > 0"
              @click="back"
              class="flex-1 rounded-lg border border-white/10 bg-slate-700 py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-600"
            >
              Kembali
            </button>
            <button
              v-if="step < steps.length - 1"
              @click="next"
              :disabled="!canNext || checking"
              class="flex-1 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-600 py-3 text-sm font-semibold text-white transition-all hover:from-sky-600 hover:to-indigo-700 disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-500"
            >
              {{ step === 0 && !user ? "Masuk untuk Lanjut" : "Lanjut" }}
            </button>
            <button
              v-else
              @click="submit"
              :disabled="joining"
              class="flex-1 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-600 py-3 text-sm font-semibold text-white transition-all hover:from-sky-600 hover:to-indigo-700 disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-500"
            >
              {{ joining ? "Memproses..." : "Setujui & Jadi Mitra" }}
            </button>
          </div>
        </div>
      </template>
    </section>
  </div>
</template>
