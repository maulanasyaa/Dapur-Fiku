import { ApiError } from '../utils/ApiError.js';
import { db } from '../config/db.js';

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

/**
 * Minta jawaban asisten tanya ke AI service (FastAPI) via POST /predict.
 */
export const askAssistant = async ({ text }: ExtractRequest) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${AI_SERVICE_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });

    if (response.status === 503) {
      throw new ApiError(503, 'Model AI belum tersedia');
    }
    if (response.status === 422) {
      throw new ApiError(422, 'Pertanyaan tidak valid');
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

interface SummaryPeriod {
  periodLabel?: string;
  startDate?: string;
  endDate?: string;
}

interface SummaryMetrics {
  sales: { amount: number; count: number };
  purchases: { amount: number; count: number };
  expenses: { amount: number; count: number };
}

const emptyMetrics = (): SummaryMetrics => ({
  sales: { amount: 0, count: 0 },
  purchases: { amount: 0, count: 0 },
  expenses: { amount: 0, count: 0 },
});

// Angka finansial dihitung di sini (deterministik), bukan diambil dari AI.
function computeMetrics(
  transactions: {
    type: string;
    totalAmount: { toNumber(): number };
  }[]
): SummaryMetrics {
  const metrics = emptyMetrics();
  for (const transaction of transactions) {
    const amount = transaction.totalAmount.toNumber();
    if (transaction.type === 'penjualan') {
      metrics.sales.amount += amount;
      metrics.sales.count += 1;
    } else if (transaction.type === 'pembelian-bahan') {
      metrics.purchases.amount += amount;
      metrics.purchases.count += 1;
    } else if (transaction.type === 'pengeluaran') {
      metrics.expenses.amount += amount;
      metrics.expenses.count += 1;
    }
  }
  return metrics;
}

// Ubah transaksi DB → entri yang dipahami AI /summary (per transaksi).
// Item hanya disertakan bila transaksi berisi satu item, agar Jumlah transaksi
// tidak menggelembung dan produk terlaris tetap akurat.
function toAiTransaction(transaction: {
  type: string;
  date: Date;
  totalAmount: { toNumber(): number };
  items: { itemName: string; quantity: { toNumber(): number }; unit: string }[];
}) {
  const entry: Record<string, unknown> = {
    transaction_type:
      transaction.type === 'pembelian-bahan' ? 'pembelian' : transaction.type,
    date: transaction.date.toISOString().slice(0, 10),
    price_idr: transaction.totalAmount.toNumber(),
  };
  if (transaction.items.length === 1) {
    const item = transaction.items[0];
    entry.item_name = item.itemName;
    entry.quantity = item.quantity.toNumber();
    entry.unit = item.unit;
  }
  return entry;
}

export const summarizeTransactions = async (
  userId: string,
  { periodLabel, startDate, endDate }: SummaryPeriod
) => {
  const transactions = await db.transaction.findMany({
    where: {
      userId,
      deletedAt: null,
      date: {
        gte: startDate ? new Date(startDate) : undefined,
        lte: endDate ? new Date(endDate) : undefined,
      },
    },
    select: {
      type: true,
      date: true,
      totalAmount: true,
      items: {
        select: { itemName: true, quantity: true, unit: true },
        orderBy: { sortOrder: 'asc' },
      },
    },
    orderBy: { date: 'asc' },
  });

  if (transactions.length === 0) {
    return {
      summary: 'Belum ada transaksi pada periode ini.',
      source: 'empty',
      model: null,
      fallback_reason: null,
      generated_at: new Date().toISOString(),
      metrics: emptyMetrics(),
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${AI_SERVICE_URL}/summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        period_label: periodLabel,
        transactions: transactions.map(toAiTransaction),
      }),
      signal: controller.signal,
    });

    const raw = await response.text();
    let detail = '';
    try {
      const parsed = JSON.parse(raw) as { detail?: unknown };
      detail = typeof parsed.detail === 'string' ? parsed.detail : JSON.stringify(parsed.detail ?? '');
    } catch {
      detail = raw.slice(0, 300);
    }
    if (response.status === 422) {
      throw new ApiError(422, `Data transaksi tidak valid untuk AI: ${detail}`);
    }
    if (!response.ok) {
      throw new ApiError(502, 'Layanan AI sedang bermasalah');
    }
    const ai = JSON.parse(raw) as Record<string, unknown>;
    // Angka selalu dari backend, AI hanya narasi.
    return { ...ai, metrics: computeMetrics(transactions) };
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
