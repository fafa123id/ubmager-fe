<script setup>
const props = defineProps({
  isOpen: { type: Boolean, default: false },
  product: { type: Object, default: null },
});
const emit = defineEmits(["close", "saved"]);

const { fetchOptions, createProduct, updateProduct } = useSeller();
const { apiError } = useFormat();

const options = ref({ types: [], categories: {} });
const saving = ref(false);
const errorMessage = ref(null);
const form = reactive({
  name: "",
  type: "",
  category: "",
  price: null,
  quantity: 1,
  status: "available",
  description: "",
});
const images = reactive({ image1: null, image2: null, image3: null });
const previews = reactive({ image1: null, image2: null, image3: null });

const isEdit = computed(() => !!props.product);
const categories = computed(() => options.value.categories?.[form.type] || []);
const imageSlots = [
  { key: "image1", label: "Foto utama", required: true },
  { key: "image2", label: "Foto 2", required: false },
  { key: "image3", label: "Foto 3", required: false },
];

const reset = () => {
  const p = props.product;
  form.name = p?.name || "";
  form.type = p?.type || options.value.types?.[0] || "";
  form.category = p?.category || "";
  form.price = p ? Number(p.price) : null;
  form.quantity = p ? Number(p.quantity) : 1;
  form.status = p?.status || "available";
  form.description = p?.description || "";
  for (const slot of imageSlots) {
    images[slot.key] = null;
    previews[slot.key] = p?.[slot.key] || null;
  }
  errorMessage.value = null;
};

watch(
  () => props.isOpen,
  async (open) => {
    if (!open) return;
    try {
      options.value = await fetchOptions();
    } catch (err) {
      errorMessage.value = apiError(err, "Gagal memuat kategori");
    }
    reset();
  }
);

watch(
  () => form.type,
  () => {
    if (!categories.value.includes(form.category)) {
      form.category = "";
    }
  }
);

const onFile = (key, event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) {
    errorMessage.value = "Ukuran foto maksimal 2 MB.";
    event.target.value = "";
    return;
  }
  images[key] = file;
  previews[key] = URL.createObjectURL(file);
};

const validate = () => {
  if (!form.name.trim()) return "Nama produk wajib diisi.";
  if (!form.type) return "Pilih tipe produk.";
  if (!form.category) return "Pilih kategori produk.";
  if (form.price === null || form.price === "" || Number(form.price) < 0) return "Harga tidak valid.";
  if (Number(form.quantity) < 0) return "Stok tidak valid.";
  if (!form.description.trim()) return "Deskripsi wajib diisi.";
  if (!isEdit.value && !images.image1) return "Foto utama wajib diunggah.";
  return null;
};

const submit = async () => {
  errorMessage.value = validate();
  if (errorMessage.value) return;

  const data = new FormData();
  Object.entries(form).forEach(([key, value]) => data.append(key, value ?? ""));
  Object.entries(images).forEach(([key, file]) => {
    if (file) data.append(key, file);
  });

  saving.value = true;
  try {
    if (isEdit.value) {
      await updateProduct(props.product.id, data);
    } else {
      await createProduct(data);
    }
    useSwal().showSuccess(isEdit.value ? "Produk diperbarui" : "Produk ditambahkan");
    emit("saved");
    emit("close");
  } catch (err) {
    errorMessage.value = apiError(err, "Gagal menyimpan produk");
  } finally {
    saving.value = false;
  }
};

const inputClass =
  "w-full rounded-lg border border-white/10 bg-slate-700/50 px-3 py-2.5 text-slate-100 placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none focus:ring-2 focus:ring-sky-400/20";
</script>

<template>
  <MyModal id="seller-product-form" :show="isOpen" @close="emit('close')" maxWidth="2xl">
    <div class="max-h-[90dvh] overflow-auto rounded-2xl text-slate-200">
      <div class="border-b border-white/10 bg-slate-800/80 px-6 py-4 backdrop-blur">
        <h2 class="text-xl font-bold text-slate-100">{{ isEdit ? "Edit Produk" : "Tambah Produk" }}</h2>
      </div>

      <form class="space-y-5 p-6" @submit.prevent="submit">
        <div>
          <p class="mb-2 text-sm font-semibold text-slate-400">Foto produk</p>
          <div class="grid grid-cols-3 gap-3">
            <label
              v-for="slot in imageSlots"
              :key="slot.key"
              class="group relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/15 bg-white/5 transition hover:border-sky-400/50"
            >
              <img v-if="previews[slot.key]" :src="previews[slot.key]" :alt="slot.label" class="absolute inset-0 h-full w-full object-cover" />
              <span
                class="relative z-10 rounded-md bg-slate-900/70 px-2 py-1 text-center text-xs text-slate-300"
                :class="previews[slot.key] ? 'opacity-0 group-hover:opacity-100' : ''"
              >
                {{ previews[slot.key] ? "Ganti" : slot.label }}<span v-if="slot.required && !isEdit" class="text-red-300">*</span>
              </span>
              <input type="file" accept="image/jpeg,image/png" class="hidden" @change="onFile(slot.key, $event)" />
            </label>
          </div>
          <p class="mt-2 text-xs text-slate-500">JPG/PNG, maksimal 2 MB per foto.</p>
        </div>

        <div>
          <label for="pf-name" class="mb-1.5 block text-sm font-semibold text-slate-400">Nama produk</label>
          <input id="pf-name" v-model="form.name" type="text" :class="inputClass" placeholder="Contoh: Kalkulator Casio fx-991" />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="pf-type" class="mb-1.5 block text-sm font-semibold text-slate-400">Tipe</label>
            <select id="pf-type" v-model="form.type" :class="inputClass">
              <option v-for="t in options.types" :key="t" :value="t">{{ t }}</option>
            </select>
          </div>
          <div>
            <label for="pf-category" class="mb-1.5 block text-sm font-semibold text-slate-400">Kategori</label>
            <select id="pf-category" v-model="form.category" :class="inputClass">
              <option value="" disabled>Pilih kategori</option>
              <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-3">
          <div>
            <label for="pf-price" class="mb-1.5 block text-sm font-semibold text-slate-400">Harga (Rp)</label>
            <input id="pf-price" v-model.number="form.price" type="number" min="0" :class="inputClass" placeholder="0" />
          </div>
          <div>
            <label for="pf-qty" class="mb-1.5 block text-sm font-semibold text-slate-400">Stok</label>
            <input id="pf-qty" v-model.number="form.quantity" type="number" min="0" :class="inputClass" />
          </div>
          <div>
            <label for="pf-status" class="mb-1.5 block text-sm font-semibold text-slate-400">Status</label>
            <select id="pf-status" v-model="form.status" :class="inputClass">
              <option value="available">Tersedia</option>
              <option value="unavailable">Disembunyikan</option>
            </select>
          </div>
        </div>

        <div>
          <label for="pf-desc" class="mb-1.5 block text-sm font-semibold text-slate-400">Deskripsi</label>
          <textarea id="pf-desc" v-model="form.description" rows="4" :class="inputClass" placeholder="Kondisi, spesifikasi, cara serah terima..."></textarea>
        </div>

        <div v-if="errorMessage" class="rounded-lg border border-red-500/30 bg-red-500/10 p-3">
          <p class="text-sm text-red-300">{{ errorMessage }}</p>
        </div>

        <div class="flex gap-3 pt-2">
          <button
            type="button"
            @click="emit('close')"
            class="flex-1 rounded-lg border border-white/10 bg-slate-700 py-3 font-semibold text-slate-200 transition-colors hover:bg-slate-600"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="saving"
            class="flex-1 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-600 py-3 font-semibold text-white transition-all hover:from-sky-600 hover:to-indigo-700 disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-500"
          >
            {{ saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Tambah Produk" }}
          </button>
        </div>
      </form>
    </div>
  </MyModal>
</template>
