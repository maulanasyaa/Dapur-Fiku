// Perhitungan HPP


import type { RecipeDetail } from '@/types/hpp-menu';

export function formatRupiah(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function calculateTotalCost(recipe: RecipeDetail) {
  const ingredientTotal = recipe.ingredients.reduce(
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
