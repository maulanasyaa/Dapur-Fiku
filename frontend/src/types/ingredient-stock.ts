export interface Ingredient {
  id: number;
  code: string;
  name: string;
  category: string;
  unit: string;
  unitPrice: number;
  stock: number;
  minimumStock: number;
}

export interface StockMovement {
  id: number;
  ingredientId: number;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  note: string;
  date: string;
}
