export const useCart = () => {
  const nuxtApp = useNuxtApp();
  const items = useState("cart_items", () => []);
  const summary = useState("cart_summary", () => ({ total_items: 0, subtotal: 0, fees: 0, total_price: 0 }));
  const count = useState("cart_count", () => 0);
  const loading = useState("cart_loading", () => false);

  const fetchCart = async () => {
    loading.value = true;
    try {
      const res = await nuxtApp.$api.get("/api/cart");
      items.value = res.data.data.items;
      summary.value = res.data.data.summary;
      count.value = items.value.length;
      return res.data.data;
    } finally {
      loading.value = false;
    }
  };

  const fetchCount = async () => {
    try {
      const res = await nuxtApp.$api.get("/api/cart/count");
      count.value = res.data.data.count;
    } catch {
      count.value = 0;
    }
    return count.value;
  };

  const addToCart = async (productId, quantity = 1, { refreshCount = true } = {}) => {
    const res = await nuxtApp.$api.post("/api/cart", { product_id: productId, quantity });
    if (refreshCount) await fetchCount();
    return res.data;
  };

  const addWithFlight = async (productId, sourceEl, imageUrl = null, quantity = 1) => {
    const data = await addToCart(productId, quantity, { refreshCount: false });
    await useFlyToCart().fly(sourceEl, imageUrl);
    await fetchCount();
    return data;
  };

  const updateQuantity = async (cartId, quantity) => {
    const res = await nuxtApp.$api.patch(`/api/cart/${cartId}`, { quantity });
    return res.data;
  };

  const removeItem = async (cartId) => {
    const res = await nuxtApp.$api.delete(`/api/cart/${cartId}`);
    await fetchCount();
    return res.data;
  };

  const clearCart = async () => {
    const res = await nuxtApp.$api.delete("/api/cart");
    items.value = [];
    count.value = 0;
    return res.data;
  };

  const checkoutCart = async (cartIds, payMethod, address = null) => {
    const res = await nuxtApp.$api.post("/api/checkout/cart", {
      cart_ids: cartIds,
      pay_method: payMethod,
      address,
    });
    await fetchCount();
    return res.data;
  };

  const getTransaction = async (receipt) => {
    const res = await nuxtApp.$api.get(`/api/transaction/${receipt}`);
    return res.data.data;
  };

  const reset = () => {
    items.value = [];
    count.value = 0;
  };

  return {
    items,
    summary,
    count,
    loading,
    fetchCart,
    fetchCount,
    addToCart,
    addWithFlight,
    updateQuantity,
    removeItem,
    clearCart,
    checkoutCart,
    getTransaction,
    reset,
  };
};
