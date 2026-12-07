export const useSeller = () => {
  const nuxtApp = useNuxtApp();
  const options = useState("seller_product_options", () => null);

  const isSeller = computed(() => Number(useAuth().user.value?.data?.role_id) === 1);

  const fetchOptions = async () => {
    if (options.value) return options.value;
    const res = await nuxtApp.$api.get("/api/product-options");
    options.value = res.data.data;
    return options.value;
  };

  const myProducts = async (params = {}) => {
    const res = await nuxtApp.$api.get("/api/my-products", { params });
    return res.data.data;
  };

  const createProduct = async (formData) => {
    const res = await nuxtApp.$api.post("/api/product", formData);
    return res.data;
  };

  const updateProduct = async (id, formData) => {
    formData.append("_method", "PUT");
    const res = await nuxtApp.$api.post(`/api/product/${id}`, formData);
    return res.data;
  };

  const deleteProduct = async (id, force = false) => {
    const res = await nuxtApp.$api.delete(`/api/product/${id}`, { params: force ? { force: true } : {} });
    return res.data;
  };

  const incomingOrders = async (status = null) => {
    const res = await nuxtApp.$api.get("/api/orders", { params: status ? { status } : {} });
    return res.data.data;
  };

  const processOrder = async (id) => {
    const res = await nuxtApp.$api.get(`/api/orders/${id}/process`);
    return res.data;
  };

  return {
    isSeller,
    options,
    fetchOptions,
    myProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    incomingOrders,
    processOrder,
  };
};
