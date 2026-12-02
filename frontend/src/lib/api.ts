import axios, { AxiosError, type AxiosInstance } from 'axios';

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
    url.startsWith('/auth/me')
  );
}

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;
    const url = error.config?.url;

    if (status === 401 && !isAuthPath(url)) {
      // Token kedaluwarsa — biarkan AuthProvider yang menangani (logout).
      unauthorizedHandler?.();
    }

    const message =
      error.response?.data?.message ?? 'Terjadi kesalahan. Coba lagi.';
    return Promise.reject(new Error(message));
  }
);
