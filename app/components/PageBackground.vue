<template>
  <div class="pointer-events-none" aria-hidden="true">
    <div
      class="absolute inset-0 -z-20 bg-[radial-gradient(60%_60%_at_50%_10%,#0f172a_0%,#0b1220_50%,#0a0f1a_100%)]"
    ></div>
    <div
      class="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,transparent,rgba(0,0,0,.25))]"
    ></div>
    <div
      class="absolute inset-0 -z-10 opacity-15 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
    >
      <div
        class="h-full w-full bg-[length:42px_42px] bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)]"
      ></div>
    </div>
    <div class="drift-a absolute -left-24 -top-20 -z-10 h-80 w-80 rounded-full bg-sky-500/15 blur-3xl"></div>
    <div class="drift-b absolute -bottom-24 -right-16 -z-10 h-80 w-80 rounded-full bg-indigo-500/15 blur-3xl"></div>
  </div>
</template>

<style scoped>
.drift-a {
  animation: drift-a 26s ease-in-out infinite alternate;
}
.drift-b {
  animation: drift-b 32s ease-in-out infinite alternate;
}
@keyframes drift-a {
  to {
    translate: 60px 40px;
    scale: 1.15;
  }
}
@keyframes drift-b {
  to {
    translate: -50px -60px;
    scale: 1.1;
  }
}
</style>
