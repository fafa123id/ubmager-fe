export default defineNuxtPlugin(() => {
  const { fetchUser, isLoggedIn } = useAuth();
  const { setLoading } = useLoading();

  if (!(isLoggedIn.value === true || isLoggedIn.value === "true")) {
    setLoading(false);
    return;
  }

  setLoading(true);
  fetchUser().finally(() => setLoading(false));
});
