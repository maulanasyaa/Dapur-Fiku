// Sumber tunggal status stok bahan baku. Dipakai daftar bahan, peringatan stok,
// ringkasan persediaan, dan laporan ekspor agar ambangnya selalu sama.

import type { Ingredient } from '@/types/ingredient-stock';

export type IngredientStatus = 'critical' | 'low' | 'safe';

export function getIngredientStatus(
  item: Pick<Ingredient, 'stock' | 'minimumStock'>
): IngredientStatus {
  if (item.stock <= item.minimumStock) return 'critical';
  if (item.stock <= item.minimumStock * 1.5) return 'low';
  return 'safe';
}

export const INGREDIENT_STATUS: Record<
  IngredientStatus,
  { label: string; badge: string }
> = {
  critical: {
    label: 'Kritis',
    badge: 'border-expense/30 bg-expense/10 text-expense',
  },
  low: {
    label: 'Menipis',
    badge: 'border-warning/30 bg-warning/10 text-warning',
  },
  safe: {
    label: 'Aman',
    badge: 'border-success/30 bg-success/10 text-success',
  },
};
