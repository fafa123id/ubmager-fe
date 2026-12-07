<script setup>
import { computed, ref } from "vue";

const props = defineProps({
  product: {
    type: Object,
    required: true,
  },
});

defineEmits(["click", "add-to-cart", "view-details"]);

const currentImageIndex = ref(0);
const imageBox = ref(null);
const adding = ref(false);
const justAdded = ref(false);

const { addWithFlight } = useCart();
const { formatPrice, apiError } = useFormat();
const { onTouchStart, onTouchMove, onTouchEnd, onClickGuard } = useSwipe();

const productImages = computed(() =>
  [props.product.image1, props.product.image2, props.product.image3].filter(Boolean)
);
const currentImage = computed(() => productImages.value[currentImageIndex.value] || props.product.image1);
const isAvailable = computed(() => Number(props.product.quantity) > 0 && props.product.status !== "unavailable");
const ownerId = computed(() => props.product.owner?.id ?? props.product.user_id);
const ownerName = computed(() => props.product.owner?.name ?? props.product.user?.name);
const rating = computed(() => Number(props.product.rating || 0));

const changeImage = (idx) => {
  const last = productImages.value.length - 1;
  currentImageIndex.value = Math.min(Math.max(Number(idx), 0), Math.max(last, 0));
};

const quickAdd = async () => {
  const user = useAuth().user.value;
  if (!user) {
    return navigateTo(`/auth/login?next=/produk/${props.product.id}`);
  }
  if (ownerId.value === user.data?.id) {
    useSwal().showInfo("Produk milikmu", "Kamu tidak bisa membeli produk sendiri.");
    return;
  }
  if (adding.value) return;
  adding.value = true;
  try {
    await addWithFlight(props.product.id, imageBox.value, currentImage.value);
    justAdded.value = true;
    setTimeout(() => (justAdded.value = false), 1400);
  } catch (err) {
    useSwal().showError(apiError(err, "Gagal menambahkan ke keranjang."));
  } finally {
    adding.value = false;
  }
};
</script>

<template>
  <NuxtLink
    :to="`/produk/${product.id}`"
    class="group/card relative flex h-full flex-col overflow-hidden rounded-[22px] border border-white/[0.08] bg-slate-900/60 backdrop-blur-xl transition-[border-color,translate,box-shadow] duration-500 ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-1 hover:border-white/15 hover:shadow-[0_24px_50px_-24px_rgba(56,189,248,.35)]"
    @touchstart.passive="onTouchStart"
    @touchmove.passive="onTouchMove"
    @touchend="onTouchEnd(() => changeImage(currentImageIndex - 1), () => changeImage(currentImageIndex + 1))"
    @click="onClickGuard"
  >
    <div ref="imageBox" class="relative aspect-[4/3] overflow-hidden bg-slate-800">
      <Transition name="image-fade">
        <img
          :key="currentImageIndex"
          :src="currentImage"
          :alt="product.name"
          loading="lazy"
          class="absolute inset-0 h-full w-full object-cover transition-[scale,filter] duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover/card:scale-[1.06]"
          :class="isAvailable ? '' : 'grayscale-[60%]'"
        />
      </Transition>
      <div class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/70 to-transparent"></div>

      <span
        v-if="!isAvailable"
        class="absolute left-3 top-3 rounded-full bg-slate-950/70 px-2.5 py-1 text-[11px] font-semibold text-red-300 ring-1 ring-red-400/30 backdrop-blur"
      >
        Habis
      </span>
      <span
        v-else-if="product.quantity < 5"
        class="absolute left-3 top-3 rounded-full bg-slate-950/70 px-2.5 py-1 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30 backdrop-blur"
      >
        Sisa {{ product.quantity }}
      </span>

      <div v-if="productImages.length > 1" class="absolute bottom-3 left-3 flex gap-1">
        <button
          v-for="(_, idx) in productImages"
          :key="idx"
          @click.prevent.stop="changeImage(idx)"
          class="h-1.5 rounded-full transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
          :class="idx === currentImageIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/70'"
          :aria-label="`Foto ${idx + 1}`"
        />
      </div>

      <button
        v-if="isAvailable"
        @click.prevent.stop="quickAdd"
        :disabled="adding"
        class="absolute bottom-2 right-2 grid h-9 w-9 place-items-center sm:bottom-3 sm:right-3 sm:h-10 sm:w-10 rounded-full bg-white text-slate-900 shadow-lg shadow-black/30 transition-[scale,background-color,opacity] duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] hover:scale-110 hover:bg-sky-100 focus-visible:opacity-100 sm:opacity-0 sm:group-hover/card:opacity-100"
        :class="justAdded ? '!bg-emerald-400 sm:!opacity-100' : ''"
        :aria-label="`Tambah ${product.name} ke keranjang`"
      >
        <Transition name="swap" mode="out-in">
          <svg v-if="adding" key="load" class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="3" class="opacity-25" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
          </svg>
          <svg v-else-if="justAdded" key="ok" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="m5 13 4 4L19 7" />
          </svg>
          <svg v-else key="add" class="h-[18px] w-[18px]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 4h2.2l2.1 10.2a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.2L20 8H6.1M14 2.5v5M11.5 5h5" />
          </svg>
        </Transition>
      </button>
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-1 p-3 sm:gap-1.5 sm:p-4">
      <p class="truncate text-[11px] text-slate-400 sm:text-xs">{{ product.category }}</p>
      <h3 class="line-clamp-2 break-words text-sm font-semibold leading-snug text-slate-100 sm:text-[15px]">{{ product.name }}</h3>
      <p v-if="product.sold" class="text-[11px] text-slate-500 sm:text-xs">{{ product.sold }} terjual</p>
      <p v-else-if="ownerName" class="truncate text-[11px] text-slate-500 sm:text-xs">oleh {{ ownerName }}</p>

      <div class="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1 pt-2 sm:pt-3">
        <span class="tabular-price text-[15px] font-extrabold text-white sm:text-lg">{{ formatPrice(product.price) }}</span>
        <span v-if="rating > 0" class="flex items-center gap-1 text-xs text-slate-300">
          <svg class="h-3.5 w-3.5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.07 3.29a1 1 0 0 0 .95.69h3.46c.97 0 1.37 1.24.59 1.81l-2.8 2.03a1 1 0 0 0-.36 1.12l1.07 3.3c.3.91-.76 1.68-1.54 1.11l-2.8-2.03a1 1 0 0 0-1.18 0l-2.8 2.03c-.78.57-1.84-.2-1.54-1.12l1.07-3.29a1 1 0 0 0-.36-1.12L2.98 8.72c-.78-.57-.38-1.81.59-1.81h3.46a1 1 0 0 0 .95-.69l1.07-3.29Z" />
          </svg>
          {{ rating.toFixed(1) }}
        </span>
      </div>
    </div>
  </NuxtLink>
</template>
