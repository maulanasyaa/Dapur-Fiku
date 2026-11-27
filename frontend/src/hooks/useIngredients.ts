import { useState } from 'react';
import { ingredients as initialIngredients } from '@/data/ingredients';
import type { Ingredient } from '@/types/bahanbaku-stok';

export function useIngredients() {
  const [ingredients, setIngredients] =
    useState<Ingredient[]>(initialIngredients);

  function addIngredient(data: Omit<Ingredient, 'id'>) {
    const newId = Math.max(0, ...ingredients.map((item) => item.id)) + 1;

    const newIngredient = { id: newId, ...data };

    setIngredients((current) => [...current, newIngredient]);

    return newIngredient;
  }

  function updateIngredient(id: number, data: Partial<Ingredient>) {
    setIngredients((current) =>
      current.map((item) => (item.id === id ? { ...item, ...data } : item))
    );
  }

  return {
    ingredients,
    addIngredient,
    updateIngredient,
  };
}
