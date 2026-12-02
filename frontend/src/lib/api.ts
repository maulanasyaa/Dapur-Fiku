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

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError<ApiErrorResponse>) => {
    const message =
      error.response?.data?.message ?? 'Terjadi kesalahan. Coba lagi.';
    return Promise.reject(new Error(message));
  }
);
