import { db } from '../config/db.js';
import type { DashboardSummary } from '../types/dashboard.js';

// Nama hari dalam Indonesia, index UTC (0 = Minggu).
const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const DAYS = 7;

const round2 = (value: number) => Math.round(value * 100) / 100;

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function utcKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Hitung HPP per unit hasil resep untuk setiap produk, plus kategori per nama produk.
 * Dipakai untuk menghitung Total HPP & penjualan per kategori pada dashboard.
 */
async function getProductCostInfo() {
  const products = await db.product.findMany({
    include: {
      recipe: {
        include: {
          ingredients: {
            include: { ingredient: { select: { unitPrice: true } } },
          },
          additionalCosts: true,
        },
      },
    },
  });

  const unitCostByName = new Map<string, number>();
  const categoryByName = new Map<string, string>();

  for (const product of products) {
    categoryByName.set(product.name, product.category);
    const recipe = product.recipe;
    if (!recipe) continue;

    const ingredientCost = recipe.ingredients.reduce(
      (sum, line) => sum + Number(line.quantity) * Number(line.ingredient.unitPrice),
      0
    );
    const additionalCost = recipe.additionalCosts.reduce(
      (sum, cost) => sum + Number(cost.amount),
      0
    );
    const yieldQuantity = Number(recipe.yieldQuantity) || 1;
    unitCostByName.set(product.name, round2((ingredientCost + additionalCost) / yieldQuantity));
  }

  return { unitCostByName, categoryByName };
}

export const getDashboardSummary = async (userId?: string): Promise<DashboardSummary> => {
  const today = startOfUtcDay(new Date());
  const start = addDays(today, -(DAYS - 1));

  const transactions = await db.transaction.findMany({
    where: {
      ...(userId ? { userId } : {}),
      deletedAt: null,
      date: { gte: start, lte: today },
    },
    select: {
      type: true,
      date: true,
      totalAmount: true,
      items: {
        select: {
          itemName: true,
          quantity: true,
          unitPrice: true,
        },
      },
    },
  });

  const { unitCostByName, categoryByName } = await getProductCostInfo();

  // Inisialisasi bucket per hari.
  const dailySales = new Map<string, { penjualan: number; pembelian: number }>();
  const dailyTransactions = new Map<string, number>();
  for (let i = 0; i < DAYS; i++) {
    const key = utcKey(addDays(start, i));
    dailySales.set(key, { penjualan: 0, pembelian: 0 });
    dailyTransactions.set(key, 0);
  }

  const itemQuantity = new Map<string, number>();
  const itemRevenue = new Map<string, number>();
  const categorySales = new Map<string, number>();

  let revenue = 0;
  let purchases = 0;
  let totalHpp = 0;

  for (const transaction of transactions) {
    const key = utcKey(transaction.date);
    dailyTransactions.set(key, (dailyTransactions.get(key) ?? 0) + 1);

    if (transaction.type === 'penjualan') {
      const amount = Number(transaction.totalAmount);
      revenue += amount;
      const daySales = dailySales.get(key);
      if (daySales) daySales.penjualan += amount;

      for (const item of transaction.items) {
        const quantity = Number(item.quantity);
        const lineAmount = quantity * Number(item.unitPrice);

        itemQuantity.set(item.itemName, (itemQuantity.get(item.itemName) ?? 0) + quantity);
        itemRevenue.set(item.itemName, (itemRevenue.get(item.itemName) ?? 0) + lineAmount);

        totalHpp += quantity * (unitCostByName.get(item.itemName) ?? 0);

        const category = categoryByName.get(item.itemName) ?? 'Lainnya';
        categorySales.set(category, (categorySales.get(category) ?? 0) + lineAmount);
      }
    } else if (transaction.type === 'pembelian-bahan') {
      const amount = Number(transaction.totalAmount);
      purchases += amount;
      const daySales = dailySales.get(key);
      if (daySales) daySales.pembelian += amount;
    }
  }

  // Produk paling laris (berdasarkan kuantitas terjual).
  let topName = '';
  let topUnits = 0;
  for (const [name, units] of itemQuantity) {
    if (units > topUnits) {
      topName = name;
      topUnits = units;
    }
  }

  const topProducts = [...itemQuantity.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, units]) => ({ name, units }));

  const categorySalesList = [...categorySales.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([category, penjualan]) => ({ category, penjualan: round2(penjualan) }));

  const keys = [...dailySales.keys()].sort();
  const dailySalesList = keys.map((key) => {
    const { penjualan, pembelian } = dailySales.get(key)!;
    const label = DAY_LABELS[new Date(key + 'T00:00:00Z').getUTCDay()];
    return { label, penjualan: round2(penjualan), pembelian: round2(pembelian) };
  });

  const dailyTransactionsList = keys.map((key) => ({
    label: DAY_LABELS[new Date(key + 'T00:00:00Z').getUTCDay()],
    jumlah: dailyTransactions.get(key) ?? 0,
  }));

  return {
    kpi: {
      productsSold: [...itemQuantity.values()].reduce((sum, value) => sum + value, 0),
      totalPurchases: round2(purchases),
      totalHpp: round2(totalHpp),
      topProduct: { name: topName || '—', units: topUnits },
      profitMargin: revenue > 0 ? Math.round(((revenue - totalHpp) / revenue) * 1000) / 10 : 0,
    },
    dailySales: dailySalesList,
    dailyTransactions: dailyTransactionsList,
    topProducts,
    categorySales: categorySalesList,
  };
};
