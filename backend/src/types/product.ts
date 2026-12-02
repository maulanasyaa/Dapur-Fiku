export interface RecipeIngredientInput {
  ingredientId: string;
  quantity: number;
}

export interface CostComponentInput {
  name: string;
  amount: number;
}

export interface RecipeInput {
  yieldQuantity: number;
  yieldUnit: string;
  ingredients: RecipeIngredientInput[];
  additionalCosts: CostComponentInput[];
}

export interface ProductInput {
  name: string;
  category: string;
  price: number;
  recipe: RecipeInput;
}

export interface ProductUpdateInput {
  name?: string;
  category?: string;
  price?: number;
  recipe?: Partial<RecipeInput>;
}
