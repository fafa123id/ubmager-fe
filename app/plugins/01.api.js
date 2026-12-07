import axios from "axios";

const AUTH_FREE_URLS = ["/api/refresh", "/api/login", "/api/logout", "/api/register"];
const EXPIRY_MARGIN_MS = 30 * 1000;

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig();
  const { _clearAuth, isLoggedIn, tokenExpiresAt, setTokenExpiry } = useAuth();

  const api = axios.create({
    baseURL: config.public.apiBase,
    headers: { Accept: "application/json" },
    withCredentials: true,
  });

  let refreshing = null;

  const refreshSession = () => {
    if (!refreshing) {
      refreshing = api
        .post("/api/refresh", null, { _skipAuthRefresh: true })
        .then((res) => {
          setTokenExpiry(res.data?.expires_in);
          return true;
        })
        .catch((err) => {
          _clearAuth();
          throw err;
        })
        .finally(() => {
          refreshing = null;
        });
    }
    return refreshing;
  };

  const isAuthFree = (url = "") => AUTH_FREE_URLS.some((path) => url.startsWith(path));
  const loggedIn = () => isLoggedIn.value === true || isLoggedIn.value === "true";

  api.interceptors.request.use(async (request) => {
    if (request._skipAuthRefresh || isAuthFree(request.url) || !loggedIn()) {
      return request;
    }
    const expiresAt = Number(tokenExpiresAt.value || 0);
    if (expiresAt && Date.now() > expiresAt - EXPIRY_MARGIN_MS) {
      try {
        await refreshSession();
      } catch {
        return request;
      }
    }
    return request;
  });

  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const request = error.config || {};
      const shouldRefresh =
        error.response?.status === 401 &&
        !request._retry &&
        !request._skipAuthRefresh &&
        !isAuthFree(request.url) &&
        loggedIn();

      if (!shouldRefresh) {
        return Promise.reject(error);
      }

      request._retry = true;
      try {
        await refreshSession();
        return api(request);
      } catch (refreshError) {
        const route = useRoute();
        const middleware = [].concat(route.meta.middleware || []);
        if (!route.path.startsWith("/auth") && middleware.includes("auth")) {
          navigateTo(`/auth/login?next=${encodeURIComponent(route.fullPath)}`, { replace: true });
        }
        return Promise.reject(error);
      }
    }
  );

  return {
    provide: { api },
  };
});
