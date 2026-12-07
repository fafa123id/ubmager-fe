export const useNego = () => {
  const nuxtApp = useNuxtApp();

  const myNegos = async (filter = null) => {
    const res = await nuxtApp.$api.get("/api/nego", { params: filter ? { filter } : {} });
    return res.data.data;
  };

  const requestNego = async (productId, negoPrice) => {
    const res = await nuxtApp.$api.post("/api/nego", { product_id: productId, nego_price: negoPrice });
    return res.data;
  };

  const cancelNego = async (id) => {
    const res = await nuxtApp.$api.get(`/api/nego/cancel/${id}`);
    return res.data;
  };

  const sellerNegos = async (filter = null) => {
    const res = await nuxtApp.$api.get("/api/nego-seller", { params: filter ? { filter } : {} });
    return res.data.data;
  };

  const acceptNego = async (id) => {
    const res = await nuxtApp.$api.get(`/api/nego/accept/${id}`);
    return res.data;
  };

  const declineNego = async (id) => {
    const res = await nuxtApp.$api.get(`/api/nego/decline/${id}`);
    return res.data;
  };

  const statusMap = {
    pending: { label: "Menunggu", classes: "bg-amber-500/20 text-amber-300 ring-amber-500/30" },
    accepted: { label: "Diterima", classes: "bg-emerald-500/20 text-emerald-300 ring-emerald-500/30" },
    rejected: { label: "Ditolak", classes: "bg-red-500/20 text-red-300 ring-red-500/30" },
    cancelled: { label: "Dibatalkan", classes: "bg-slate-500/20 text-slate-300 ring-slate-500/30" },
    used: { label: "Sudah Dipakai", classes: "bg-indigo-500/20 text-indigo-300 ring-indigo-500/30" },
  };

  return { myNegos, requestNego, cancelNego, sellerNegos, acceptNego, declineNego, statusMap };
};
