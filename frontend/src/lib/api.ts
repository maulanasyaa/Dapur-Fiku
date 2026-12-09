import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

interface ApiErrorResponse {
  message?: string;
  details?: Array<{ path: string; message: string }>;
}

export const api: AxiosInstance = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Callback yang dipanggil saat request terproteksi mendapat 401
// (token kedaluwarsa / tidak valid). Didaftarkan oleh AuthProvider.
let unauthorizedHandler: (() => void) | null = null;

export function onUnauthorized(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

// Origin auth yang 401-nya bukan berarti sesi kedaluwarsa
// (login salah password, cek sesi saat load, dll).
function isAuthPath(url: string | undefined): boolean {
  if (!url) return false;
  return (
    url.startsWith('/auth/login') ||
    url.startsWith('/auth/register') ||
    url.startsWith('/auth/me') ||
    url.startsWith('/auth/refresh')
  );
}

// Refresh token (satu diproses untuk semua request bersamaan).
let refreshPromise: Promise<boolean> | null = null;
function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = api
      .post('/auth/refresh')
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;
    const url = error.config?.url;

    if (status === 401 && !isAuthPath(url)) {
      const config = error.config as
        | (InternalAxiosRequestConfig & { _retry?: boolean })
        | undefined;

      // Coba perpanjang sesi sekali, lalu ulangi request asli.
      if (config && !config._retry) {
        config._retry = true;
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          return api(config);
        }
      }

      // Refresh gagal — token kedaluwarsa; biarkan AuthProvider yang menangani.
      unauthorizedHandler?.();
    }

    const message =
      error.response?.data?.message ?? 'Terjadi kesalahan. Coba lagi.';
    return Promise.reject(new Error(message));
  }
);
