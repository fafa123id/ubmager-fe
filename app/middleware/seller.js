export default defineNuxtRouteMiddleware(async () => {
  if (import.meta.server) return;

  const { user, fetchUser } = useAuth();

  if (!user.value) {
    await fetchUser();
  }

  if (Number(user.value?.data?.role_id) !== 1) {
    return navigateTo("/mitra", { replace: true });
  }
});
