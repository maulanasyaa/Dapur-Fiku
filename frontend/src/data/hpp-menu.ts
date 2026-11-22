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

export const recipeDetails: Record<number, RecipeDetail> = {
  1: {
    yieldQuantity: 10,
    yieldUnit: 'potong',
    ingredients: [
      { name: 'Tepung Terigu', quantity: 500, unit: 'gram', unitPrice: 120 },
      { name: 'Telur', quantity: 6, unit: 'butir', unitPrice: 2500 },
      { name: 'Gula Pasir', quantity: 300, unit: 'gram', unitPrice: 180 },
      { name: 'Pasta Pandan', quantity: 20, unit: 'ml', unitPrice: 1000 },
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
      { name: 'Dark Chocolate', quantity: 500, unit: 'gram', unitPrice: 300 },
      { name: 'Tepung Terigu', quantity: 400, unit: 'gram', unitPrice: 120 },
      { name: 'Telur', quantity: 5, unit: 'butir', unitPrice: 2500 },
      { name: 'Mentega', quantity: 300, unit: 'gram', unitPrice: 250 },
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
      { name: 'Tepung Terigu', quantity: 500, unit: 'gram', unitPrice: 120 },
      { name: 'Ragi', quantity: 10, unit: 'gram', unitPrice: 500 },
      { name: 'Gula Pasir', quantity: 100, unit: 'gram', unitPrice: 180 },
      { name: 'Mentega', quantity: 150, unit: 'gram', unitPrice: 250 },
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
      { name: 'Tepung Terigu', quantity: 500, unit: 'gram', unitPrice: 120 },
      { name: 'Telur', quantity: 15, unit: 'butir', unitPrice: 2500 },
      { name: 'Gula Pasir', quantity: 300, unit: 'gram', unitPrice: 180 },
      { name: 'Prune', quantity: 200, unit: 'gram', unitPrice: 400 },
    ],
    additionalCosts: [
      { name: 'Kemasan', amount: 35000 },
      { name: 'Utilitas', amount: 20000 },
      { name: 'Tenaga Kerja', amount: 30000 },
    ],
  },
};
