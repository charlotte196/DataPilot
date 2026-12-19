import axios from "axios";
import store from "@/store";
import { logout, setInfo } from "@/store/slice/authSlice";

// 接口基础路径：默认走同源 /api（开发时由 Vite 代理，线上由 Netlify / Nginx 转发）
// 若后端单独提供 https 地址，只需在 .env 里配置 VITE_API_BASE_URL，无需改代码
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

const instance = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

// 独立的刷新实例：不挂主实例的拦截器，避免刷新请求自己再触发 401 处理
const refreshInstance = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

// 免鉴权接口白名单：不注入 token、不参与 401 刷新重试
// 注意不能用 includes('/auth/') 粗暴匹配，否则 /auth/me 这类需要登录态的接口会被误伤
const AUTH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/captcha', '/auth/refresh'];
const isAuthEndpoint = (url?: string) => !!url && AUTH_ENDPOINTS.some((path) => url.includes(path));

// 解析 JWT 的 exp（秒）
function getExp(token: string): number | null {
  try {
    const arr = token.split('.');
    if (arr.length < 3) return null;
    const base64 = arr[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    return payload.exp;
  } catch {
    return null;
  }
}

// 是否临近过期（60 秒内）
export function isNearExpiry(token: string): boolean {
  const exp = getExp(token);
  if (exp == null) return false;
  return Date.now() >= (exp - 60) * 1000;
}

// 是否已过期（按 exp 真正到期判断）
export function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  const exp = getExp(token);
  if (exp == null) return true;
  return Date.now() >= exp * 1000;
}

// 共享刷新 Promise：多个请求同时 401 时，只触发一次刷新
let refreshPromise: Promise<string> | null = null;

export async function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const oldToken = store.getState().auth.token;
      const res = await refreshInstance.post('/auth/refresh', null, {
        headers: { Authorization: `Bearer ${oldToken}` },
      });
      const data = res.data?.data;
      if (!data?.token) throw new Error('刷新失败：响应缺少 token');
      store.dispatch(setInfo({ token: data.token, user: data.user }));
      return data.token as string;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

// 请求拦截器：注入 token + 主动刷新（token 临近过期时先换新）
instance.interceptors.request.use(async function (config) {
  let token = store.getState().auth.token;
  if (token && !isAuthEndpoint(config.url)) {
    // 已过期：直接登出，不再发注定失败的刷新请求
    if (isTokenExpired(token)) {
      store.dispatch(logout());
      return Promise.reject(new Error('登录已过期，请重新登录'));
    }
    // 主动刷新：未过期且临近过期（60 秒内）先换新 token，避免发出必败请求
    if (isNearExpiry(token)) {
      try {
        token = await refreshAccessToken();
      } catch (e) {
        // 刷新失败，继续用旧 token，让 401 触发被动刷新
      }
    }
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, function (error) {
  return Promise.reject(error);
});

// 响应拦截器：被动 401 刷新 + 重试
instance.interceptors.response.use(function (response) {
  // 静态托管（Cloudflare Pages / Netlify）对未命中路径会回退 index.html，状态码仍是 200
  // 这里要求业务接口必须返回 JSON，避免把一坨 HTML 当成成功数据继续往下用
  const contentType = String(response.headers?.['content-type'] ?? '')
  const hasBody = response.data !== '' && response.data != null
  const isBlob = response.config?.responseType === 'blob'
  if (!isBlob && hasBody && !contentType.includes('application/json')) {
    return Promise.reject(
      new Error(`接口返回格式异常（期望 JSON，实际 ${contentType || '未知'}），请检查接口地址与转发配置`)
    )
  }
  return response.data;
}, async function (error) {
  const config = error.config;

  // 登录/注册/验证码/刷新等鉴权接口自身的 401，直接返回，不做刷新和登出
  if (error.response?.status === 401 && isAuthEndpoint(config?.url)) {
    return Promise.reject(error);
  }

  // 业务接口 401：服务端已判定 token 不可用，先刷新一次并重试；刷新失败或无 token 直接登出
  const currentToken = store.getState().auth.token;
  if (error.response?.status === 401 && config && !(config as any)._retry && currentToken) {
    (config as any)._retry = true;
    try {
      const newToken = await refreshAccessToken();
      config.headers.Authorization = `Bearer ${newToken}`;
      return instance(config); // 用新 token 重试原请求
    } catch (e) {
      store.dispatch(logout());
    }
  } else if (error.response?.status === 401) {
    // 无 token 或重试后仍 401，直接登出
    store.dispatch(logout());
  }

  return Promise.reject(error);
});

export default instance;
