// Perhitungan HPP.
// Harga bahan dibaca dari master `ingredients` (satu sumber), bukan disalin ke resep —
// sehingga perubahan harga otomatis meng-update HPP semua resep terkait.

// menggati import menjadi sama dengan halamna bahan baku dan stok
import type { Ingredient } from '@/types/ingredient-stock';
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

/** Baris bahan yang sudah di-resolve (bergabung dengan master ingredients). */
export interface ResolvedIngredient {
  ingredientId: number;
  quantity: number;
  name: string;
  unit: string;
  unitPrice: number;
}

/** Expand satu baris resep ke data lengkap bahan. Null jika id bahan tidak ditemukan. */
export function resolveIngredient(
  line: RecipeDetail['ingredients'][number],
  ingredients: Ingredient[]
): ResolvedIngredient | null {
  const master = ingredients.find((item) => item.id === line.ingredientId);
  if (!master) return null;
  return {
    ingredientId: line.ingredientId,
    quantity: line.quantity,
    name: master.name,
    unit: master.unit,
    unitPrice: master.unitPrice,
  };
}

/** Semua baris bahan resep, di-resolve dengan harga saat ini dari master. */
export function resolveIngredients(
  recipe: RecipeDetail,
  ingredients: Ingredient[]
): ResolvedIngredient[] {
  return recipe.ingredients
    .map((line) => resolveIngredient(line, ingredients))
    .filter((line): line is ResolvedIngredient => line !== null);
}

export function calculateTotalCost(
  recipe: RecipeDetail,
  ingredients: Ingredient[]
) {
  const ingredientTotal = resolveIngredients(recipe, ingredients).reduce(
    (total, ingredient) => total + ingredient.quantity * ingredient.unitPrice,
    0
  );

  const additionalCostTotal = recipe.additionalCosts.reduce(
    (total, cost) => total + cost.amount,
    0
  );

  return ingredientTotal + additionalCostTotal;
}

export function calculateHpp(recipe: RecipeDetail, ingredients: Ingredient[]) {
  if (recipe.yieldQuantity <= 0) {
    return 0;
  }

  return calculateTotalCost(recipe, ingredients) / recipe.yieldQuantity;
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
