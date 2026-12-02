export interface Ingredient {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  unitPrice: number;
  stock: number;
  minimumStock: number;
}

export interface StockMovement {
  id: string;
  ingredientId: string;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  note: string;
  date: string;
  ingredient?: {
    code: string;
    name: string;
    unit: string;
  };
}
