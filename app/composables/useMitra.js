export const useMitra = () => {
  const nuxtApp = useNuxtApp();

  const eligibility = async () => {
    const res = await nuxtApp.$api.get("/api/mitra/eligibility");
    return res.data.data;
  };

  const join = async () => {
    const res = await nuxtApp.$api.post("/api/mitra/join", { agree_terms: true });
    await useAuth().fetchUser();
    return res.data;
  };

  return { eligibility, join };
};
