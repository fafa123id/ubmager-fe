export const useSellerProfile = () => {
  const nuxtApp = useNuxtApp();

  const getProfile = async (id) => {
    const res = await nuxtApp.$api.get(`/api/sellers/${id}`);
    return res.data.data;
  };

  const getProducts = async (id, params = {}) => {
    const res = await nuxtApp.$api.get(`/api/sellers/${id}/products`, { params });
    return { items: res.data.data, meta: res.data.meta };
  };

  const getReviews = async (id, params = {}) => {
    const res = await nuxtApp.$api.get(`/api/sellers/${id}/reviews`, { params });
    return { items: res.data.data, meta: res.data.meta };
  };

  return { getProfile, getProducts, getReviews };
};
