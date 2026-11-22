// data dummy hpp-menu
import type { Product, RecipeDetail } from '@/types/hpp-menu';

export const products: Product[] = [
  {
    id: 1,
    name: 'Chiffon Pandan Keju',
    category: 'Kue Loyang',
    price: 30000,
  },
  {
    id: 2,
    name: 'Brownies Fudgy Sekat',
    category: 'Kue Loyang',
    price: 35000,
  },
  {
    id: 3,
    name: 'Roti Sisir Mentega',
    category: 'Pastry & Roti',
    price: 18000,
  },
  {
    id: 4,
    name: 'Lapis Legit Prune',
    category: 'Kue Loyang',
    price: 400000,
  },
];

// ingredientId mengacu ke data/ingredients.ts (harga dibaca dari master).
export const recipeDetails: Record<number, RecipeDetail> = {
  1: {
    yieldQuantity: 10,
    yieldUnit: 'potong',
    ingredients: [
      { ingredientId: 1, quantity: 500 }, // Tepung Terigu
      { ingredientId: 2, quantity: 6 }, // Telur
      { ingredientId: 3, quantity: 300 }, // Gula Pasir
      { ingredientId: 4, quantity: 20 }, // Pasta Pandan
    ],
    additionalCosts: [
      { name: 'Kemasan', amount: 50000 },
      { name: 'Utilitas', amount: 27000 },
      { name: 'Tenaga Kerja', amount: 50000 },
    ],
  },

  2: {
    yieldQuantity: 10,
    yieldUnit: 'potong',
    ingredients: [
      { ingredientId: 5, quantity: 500 }, // Dark Chocolate
      { ingredientId: 1, quantity: 400 }, // Tepung Terigu
      { ingredientId: 2, quantity: 5 }, // Telur
      { ingredientId: 6, quantity: 300 }, // Mentega
    ],
    additionalCosts: [
      { name: 'Kemasan', amount: 80000 },
      { name: 'Utilitas', amount: 40000 },
      { name: 'Tenaga Kerja', amount: 50000 },
    ],
  },

  3: {
    yieldQuantity: 10,
    yieldUnit: 'buah',
    ingredients: [
      { ingredientId: 1, quantity: 500 }, // Tepung Terigu
      { ingredientId: 7, quantity: 10 }, // Ragi
      { ingredientId: 3, quantity: 100 }, // Gula Pasir
      { ingredientId: 6, quantity: 150 }, // Mentega
    ],
    additionalCosts: [
      { name: 'Kemasan', amount: 25000 },
      { name: 'Utilitas', amount: 20000 },
      { name: 'Tenaga Kerja', amount: 30000 },
    ],
  },

  4: {
    yieldQuantity: 1,
    yieldUnit: 'loyang',
    ingredients: [
      { ingredientId: 1, quantity: 500 }, // Tepung Terigu
      { ingredientId: 2, quantity: 15 }, // Telur
      { ingredientId: 3, quantity: 300 }, // Gula Pasir
      { ingredientId: 8, quantity: 200 }, // Prune
    ],
    additionalCosts: [
      { name: 'Kemasan', amount: 35000 },
      { name: 'Utilitas', amount: 20000 },
      { name: 'Tenaga Kerja', amount: 30000 },
    ],
  },
};
