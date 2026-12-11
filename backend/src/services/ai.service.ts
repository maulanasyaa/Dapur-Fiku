import { ApiError } from '../utils/ApiError.js';
import { db, Prisma } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const AI_SERVICE_URL = env.AI_SERVICE_URL;
const TIMEOUT_MS = 10_000;

/** Header JSON + kunci bersama bila dikonfigurasi. */
function aiHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (env.AI_SERVICE_KEY) headers['X-AI-Service-Key'] = env.AI_SERVICE_KEY;
  return headers;
}

interface ExtractRequest {
  text: string;
}

interface PredictMenu {
  menu_id: string;
  menu_name: string;
  score: number;
  sales_unit: string;
  catalog_selling_price_idr: number;
}

interface PredictHpp {
  menu_name: string;
  hpp_per_sales_unit_idr: number;
  total_production_cost_batch_idr: number;
  batch_yield_qty: number;
  sales_unit: string;
  catalog_selling_price_idr: number;
  gross_profit_per_unit_idr: number;
  gross_margin_pct: number;
}

interface PredictRecipe {
  menu_name: string;
  items: {
    material_name: string;
    quantity_per_batch: number;
    unit: string;
    cost_per_unit_idr: number;
    ingredient_cost_per_batch_idr: number;
  }[];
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
      headers: aiHeaders(),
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
      headers: aiHeaders(),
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

// ---------- Jawaban berbasis data DB asli (produk & resep) ----------

const normalizeName = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();

const round2 = (value: number) => Math.round(value * 100) / 100;

interface DbMenuAnswer {
  menu: PredictMenu;
  hpp: PredictHpp;
  recipe: PredictRecipe;
}

async function resolveMenuFromDb(text: string): Promise<DbMenuAnswer | null> {
  const products = await db.product.findMany({
    include: {
      recipe: {
        include: {
          ingredients: {
            include: { ingredient: { select: { name: true, unit: true, unitPrice: true } } },
          },
          additionalCosts: true,
        },
      },
    },
  });

  const q = normalizeName(text);
  let best: (typeof products)[number] | null = null;
  let bestScore = 0;
  for (const product of products) {
    const name = normalizeName(product.name);
    if (!name) continue;
    let score = 0;
    if (q === name) score = 2;
    else if (q.includes(name) || name.includes(q)) score = 1;
    else if (name.split(' ').some((token) => q.includes(token))) score = 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = product;
    }
  }
  if (!best || bestScore < 0.5 || !best.recipe) return null;

  const recipe = best.recipe;
  const yieldQuantity = Number(recipe.yieldQuantity) || 1;
  const salesUnit = recipe.yieldUnit;

  const items = recipe.ingredients.map((line) => ({
    material_name: line.ingredient.name,
    quantity_per_batch: Number(line.quantity),
    unit: line.ingredient.unit ?? '',
    cost_per_unit_idr: Number(line.ingredient.unitPrice),
    ingredient_cost_per_batch_idr: round2(
      Number(line.quantity) * Number(line.ingredient.unitPrice)
    ),
  }));
  const ingredientTotal = items.reduce((sum, i) => sum + i.ingredient_cost_per_batch_idr, 0);
  const additionalTotal = recipe.additionalCosts.reduce((sum, c) => sum + Number(c.amount), 0);
  const totalBatch = round2(ingredientTotal + additionalTotal);
  const hppPerUnit = round2(totalBatch / yieldQuantity);
  const selling = Number(best.price);
  const profit = round2(selling - hppPerUnit);
  const margin = selling > 0 ? profit / selling : 0;

  const answer: DbMenuAnswer = {
    menu: {
      menu_id: best.id,
      menu_name: best.name,
      score: Math.min(bestScore, 1),
      sales_unit: salesUnit,
      catalog_selling_price_idr: selling,
    },
    hpp: {
      menu_name: best.name,
      hpp_per_sales_unit_idr: hppPerUnit,
      total_production_cost_batch_idr: totalBatch,
      batch_yield_qty: yieldQuantity,
      sales_unit: salesUnit,
      catalog_selling_price_idr: selling,
      gross_profit_per_unit_idr: profit,
      gross_margin_pct: margin,
    },
    recipe: {
      menu_name: best.name,
      items,
    },
  };
  return answer;
}

/**
 * Jawaban asisten: minta intent ke AI, tetapi untuk HPP/resep resolve
 * ke data asli database (produk & resep) agar tidak pakai data sintetis AI.
 */
export const answerQuestion = async ({ text }: ExtractRequest) => {
  const ai = await askAssistant({ text });
  const intent = ai.intent;

  if (intent === 'tanya_hpp' || intent === 'tanya_resep') {
    const dbAnswer = await resolveMenuFromDb(text);
    if (dbAnswer) {
      const out: Record<string, unknown> = {
        ...ai,
        menu: dbAnswer.menu,
        model_name: 'database',
        model_type: 'db-resolve',
      };
      if (intent === 'tanya_hpp') out.hpp = dbAnswer.hpp;
      if (intent === 'tanya_resep') out.recipe = dbAnswer.recipe;
      return out;
    }
  }

  return ai;
};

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
  const entry: Record<string, string | number> = {
    transaction_type:
      transaction.type === 'pembelian-bahan' ? 'pembelian' : transaction.type,
    date: transaction.date.toISOString().slice(0, 10),
    // /summary hanya menerima bilangan bulat; bulatkan ke rupiah penuh
    // agar transaksi bernilai sen (Decimal 12,2) tidak ditolak 422.
    price_idr: Math.round(transaction.totalAmount.toNumber()),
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

  const payload = {
    period_label: periodLabel,
    transactions: transactions.map(toAiTransaction),
  };
  const history = {
    userId,
    feature: 'summary',
    request: { periodLabel, startDate, endDate, ...payload },
  };

  let ai: Record<string, unknown>;
  try {
    ai = await requestSummary(payload);
  } catch (error) {
    await saveGenAiHistory({
      ...history,
      status: 'error',
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }

  await saveGenAiHistory({
    ...history,
    status: 'success',
    prompt: optionalString(ai.prompt),
    response: optionalString(ai.summary),
    llmOutput: optionalString(ai.llm_output),
    source: optionalString(ai.source),
    model: optionalString(ai.model),
    fallbackReason: optionalString(ai.fallback_reason),
  });

  // Angka selalu dari backend, AI hanya narasi.
  return { ...ai, metrics: computeMetrics(transactions) };
};

const optionalString = (value: unknown) =>
  typeof value === 'string' ? value : null;

// Gagal menyimpan riwayat tidak boleh menggagalkan ringkasan yang sudah jadi.
async function saveGenAiHistory(data: Prisma.GenAiHistoryUncheckedCreateInput) {
  try {
    await db.genAiHistory.create({ data });
  } catch (error) {
    logger.error({ err: error }, 'Gagal menyimpan riwayat Gen AI');
  }
}

async function requestSummary(payload: unknown) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${AI_SERVICE_URL}/summary`, {
      method: 'POST',
      headers: aiHeaders(),
      body: JSON.stringify(payload),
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
    return JSON.parse(raw) as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(504, 'Layanan AI tidak merespons');
    }
    throw new ApiError(502, 'Tidak dapat terhubung ke layanan AI');
  } finally {
    clearTimeout(timer);
  }
}

export const listGenAiHistory = (userId: string, { limit }: { limit: number }) =>
  db.genAiHistory.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
