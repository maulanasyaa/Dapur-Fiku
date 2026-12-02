// Perhitungan HPP.
// Resep sudah membawa data bahan lengkap (dari BE /products), jadi tidak perlu
// lookup terpisah ke master ingredients.

import type { RecipeDetail } from '@/types/hpp-menu';
import { getActiveCurrency } from '@/providers/app-preferences';

const CURRENCY_LOCALE: Record<string, string> = {
  IDR: 'id-ID',
  USD: 'en-US',
  MYR: 'ms-MY',
  SGD: 'en-SG',
  JPY: 'ja-JP',
};

export function formatRupiah(value: number) {
  const currency = getActiveCurrency();
  const locale = CURRENCY_LOCALE[currency] ?? 'id-ID';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'JPY' ? 0 : 0,
  }).format(value);
}

/** Baris bahan yang sudah di-resolve (data lengkap). */
export interface ResolvedIngredient {
  ingredientId: string;
  quantity: number;
  name: string;
  unit: string;
  unitPrice: number;
}

/** Konversi baris resep ke data lengkap. Null jika data bahan tidak ada. */
export function resolveIngredient(
  line: RecipeDetail['ingredients'][number]
): ResolvedIngredient | null {
  if (!line.ingredient) return null;
  return {
    ingredientId: line.ingredientId,
    quantity: line.quantity,
    name: line.ingredient.name,
    unit: line.ingredient.unit,
    unitPrice: line.ingredient.unitPrice,
  };
}

/** Semua baris bahan resep yang valid. */
export function resolveIngredients(recipe: RecipeDetail): ResolvedIngredient[] {
  return recipe.ingredients
    .map((line) => resolveIngredient(line))
    .filter((line): line is ResolvedIngredient => line !== null);
}

export function calculateTotalCost(recipe: RecipeDetail) {
  const ingredientTotal = resolveIngredients(recipe).reduce(
    (total, ingredient) => total + ingredient.quantity * ingredient.unitPrice,
    0
  );

  const additionalCostTotal = recipe.additionalCosts.reduce(
    (total, cost) => total + cost.amount,
    0
  );

  return ingredientTotal + additionalCostTotal;
}

export function calculateHpp(recipe: RecipeDetail) {
  if (recipe.yieldQuantity <= 0) {
    return 0;
  }

  return calculateTotalCost(recipe) / recipe.yieldQuantity;
}

/** Food cost % = HPP ÷ harga jual × 100. Null jika harga jual belum diisi / tak valid. */
export function calculateFoodCostPercentage(hppPerUnit: number, price: number) {
  if (!(price > 0)) return null;
  return (hppPerUnit / price) * 100;
}

/** Margin kotor per unit = harga jual − HPP. Null jika harga jual belum diisi / tak valid. */
export function calculateMargin(hppPerUnit: number, price: number) {
  if (!(price > 0)) return null;
  return price - hppPerUnit;
}
