import {
  // Mengambil hook dari Context dengan nama alias agar tidak bentrok.
  useIngredients as useIngredientsContext,
} from '@/providers/IngredientsContext';

// Custom hook untuk mengakses data dan fungsi pengelolaan bahan baku.
export function useIngredients() {
  return useIngredientsContext();
}
