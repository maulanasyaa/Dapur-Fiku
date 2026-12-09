import { ApiError } from '../utils/ApiError.js';

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL ?? 'http://127.0.0.1:8000';
const TIMEOUT_MS = 10_000;

interface ExtractRequest {
  text: string;
}

/**
 * Minta draf transaksi ke AI service (FastAPI) via POST /extract.
 * Gateway ini hanya meneruskan + memetakan kesalahan; tidak ada logika AI di sini.
 */
export const extractTransaction = async ({ text }: ExtractRequest) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${AI_SERVICE_URL}/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });

    if (response.status === 503) {
      throw new ApiError(
        503,
        'Model AI belum tersedia. Jalankan training terlebih dahulu.'
      );
    }
    if (response.status === 422) {
      throw new ApiError(422, 'Teks tidak valid untuk diproses AI');
    }
    if (!response.ok) {
      throw new ApiError(502, 'Layanan AI sedang bermasalah');
    }
    return (await response.json()) as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(504, 'Layanan AI tidak merespons');
    }
    throw new ApiError(502, 'Tidak dapat terhubung ke layanan AI');
  } finally {
    clearTimeout(timer);
  }
};
