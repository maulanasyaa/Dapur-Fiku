// bahan baku sementara yang belum fix karena fitur bahan baku belum dibuat

import type { Ingredient } from '@/types/hpp-menu';

export const ingredients: Ingredient[] = [
  { id: 1, name: 'Tepung Terigu', unit: 'gram', unitPrice: 120, stock: 10000 },
  { id: 2, name: 'Telur', unit: 'butir', unitPrice: 2500, stock: 100 },
  { id: 3, name: 'Gula Pasir', unit: 'gram', unitPrice: 180, stock: 5000 },
  { id: 4, name: 'Pasta Pandan', unit: 'ml', unitPrice: 1000, stock: 500 },
  { id: 5, name: 'Dark Chocolate', unit: 'gram', unitPrice: 300, stock: 5000 },
  { id: 6, name: 'Mentega', unit: 'gram', unitPrice: 250, stock: 5000 },
  { id: 7, name: 'Ragi', unit: 'gram', unitPrice: 500, stock: 1000 },
  { id: 8, name: 'Prune', unit: 'gram', unitPrice: 400, stock: 2000 },
];

