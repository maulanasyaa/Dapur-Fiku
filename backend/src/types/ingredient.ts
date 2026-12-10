import type { MovementType } from '../../generated/prisma/client.js';

export interface IngredientInput {
  /** Opsional; bila kosong, backend membuat otomatis (BB-001, …). */
  code?: string;
  name: string;
  category: string;
  unit: string;
  unitPrice: number;
  minimumStock: number;
  stock?: number;
}

export interface IngredientUpdateInput {
  code?: string;
  name?: string;
  category?: string;
  unit?: string;
  unitPrice?: number;
  minimumStock?: number;
}

export interface StockMovementInput {
  ingredientId: string;
  type: MovementType;
  quantity: number;
  note?: string;
  date?: string;
}
