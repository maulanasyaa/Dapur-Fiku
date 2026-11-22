// save perhitungan hpp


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
