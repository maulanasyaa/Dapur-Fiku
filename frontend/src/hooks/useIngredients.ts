import { useState } from 'react';

import { ingredients as initialIngredients } from '@/data/ingredients';

import type { Ingredient, StockMovement } from '@/types/bahanbaku-stok';

export function useIngredients() {
  const [ingredients, setIngredients] =
    useState<Ingredient[]>(initialIngredients);

  const [movements, setMovements] = useState<StockMovement[]>([]);

  // Menambahkan bahan baku baru.
  function addIngredient(data: Omit<Ingredient, 'id'>) {
    const newId = Math.max(0, ...ingredients.map((item) => item.id)) + 1;

    const newIngredient = {
      id: newId,
      ...data,
    };

    setIngredients((current) => [...current, newIngredient]);

    return newIngredient;
  }

  // Memperbarui informasi bahan baku.
  function updateIngredient(id: number, data: Partial<Ingredient>) {
    setIngredients((current) =>
      current.map((item) => (item.id === id ? { ...item, ...data } : item))
    );
  }

  // Memproses perubahan stok dan mencatat riwayatnya.
  function applyStockMovement(data: Omit<StockMovement, 'id' | 'date'>) {
    const ingredient = ingredients.find(
      (item) => item.id === data.ingredientId
    );

    if (!ingredient || !Number.isFinite(data.quantity)) {
      return false;
    }

    if (
      data.quantity < 0 ||
      (data.type !== 'adjustment' && data.quantity === 0)
    ) {
      return false;
    }

    let newStock = ingredient.stock;

    if (data.type === 'in') {
      newStock += data.quantity;
    }

    if (data.type === 'out') {
      if (data.quantity > ingredient.stock) {
        return false;
      }

      newStock -= data.quantity;
    }

    if (data.type === 'adjustment') {
      newStock = data.quantity;
    }

    setIngredients((current) =>
      current.map((item) =>
        item.id === data.ingredientId ? { ...item, stock: newStock } : item
      )
    );

    const newMovement: StockMovement = {
      id: Math.max(0, ...movements.map((item) => item.id)) + 1,
      ...data,
      date: new Date().toISOString(),
    };

    setMovements((current) => [...current, newMovement]);

    return true;
  }

  return {
    ingredients,
    movements,
    addIngredient,
    updateIngredient,
    applyStockMovement,
  };
}
