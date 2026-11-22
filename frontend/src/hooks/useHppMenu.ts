import { useState } from 'react';

import {
  products as initialProducts,
  recipeDetails as initialRecipes,
} from '@/data/hpp-menu';

import type { Product, RecipeDetail } from '@/types/hpp-menu';

export function useHppMenu() {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [recipes, setRecipes] =
    useState<Record<number, RecipeDetail>>(initialRecipes);

  function addProduct(
    productData: Omit<Product, 'id'>,
    recipeData: RecipeDetail
  ) {
    const newId = Math.max(0, ...products.map((product) => product.id)) + 1;

    const newProduct = { id: newId, ...productData };

    setProducts((current) => [...current, newProduct]);
    setRecipes((current) => ({ ...current, [newId]: recipeData }));

    return newProduct;
  }

  return {
    products,
    recipes,
    addProduct,
  };
}
