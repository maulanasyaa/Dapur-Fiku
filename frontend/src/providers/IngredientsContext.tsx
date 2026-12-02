import { createContext, useContext, useState } from 'react';

import { ingredients as initialIngredients } from '@/data/ingredients';

import type { Ingredient, StockMovement } from '@/types/ingredient-stock';

// Mendefinisikan tipe data dan fungsi yang tersedia di Context.
interface IngredientsContextType {
  ingredients: Ingredient[];
  movements: StockMovement[];
  addIngredient: (data: Omit<Ingredient, 'id'>) => Ingredient;
  updateIngredient: (id: number, data: Partial<Ingredient>) => void;
  applyStockMovement: (data: Omit<StockMovement, 'id' | 'date'>) => boolean;
}

// Membuat Context untuk membagikan data bahan baku dan stok.
const IngredientsContext = createContext<IngredientsContextType | null>(null);

export function IngredientsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // Menginisialisasi data bahan baku dari data awal.
  const [ingredients, setIngredients] =
    useState<Ingredient[]>(initialIngredients);

  // Menyimpan riwayat pergerakan stok.
  const [movements, setMovements] = useState<StockMovement[]>([]);

  // Menambahkan bahan baku baru dengan ID otomatis.
  function addIngredient(data: Omit<Ingredient, 'id'>) {
    const newId = Math.max(0, ...ingredients.map((item) => item.id)) + 1;

    const newIngredient = { id: newId, ...data };

    setIngredients((current) => [...current, newIngredient]);

    return newIngredient;
  }

  // Memperbarui data bahan baku berdasarkan ID.
  function updateIngredient(id: number, data: Partial<Ingredient>) {
    setIngredients((current) =>
      current.map((item) => (item.id === id ? { ...item, ...data } : item))
    );
  }

  // Memproses stok masuk, keluar, atau penyesuaian stok.
  function applyStockMovement(data: Omit<StockMovement, 'id' | 'date'>) {
    const ingredient = ingredients.find(
      (item) => item.id === data.ingredientId
    );

    // Validasi bahan baku dan jumlah stok sebelum diproses.
    if (!ingredient || !Number.isFinite(data.quantity)) return false;
    if (data.quantity < 0) return false;
    if (data.type !== 'adjustment' && data.quantity === 0) return false;

    let newStock = ingredient.stock;

    if (data.type === 'in') {
      newStock += data.quantity;
    } else if (data.type === 'out') {
      // Mencegah stok keluar melebihi stok yang tersedia.
      if (data.quantity > ingredient.stock) return false;
      newStock -= data.quantity;
    } else {
      newStock = data.quantity;
    }

    // Memperbarui jumlah stok bahan baku.
    setIngredients((current) =>
      current.map((item) =>
        item.id === data.ingredientId ? { ...item, stock: newStock } : item
      )
    );

    // Mencatat riwayat pergerakan stok dengan ID dan tanggal otomatis.
    const newMovement: StockMovement = {
      id: Math.max(0, ...movements.map((item) => item.id)) + 1,
      ...data,
      date: new Date().toISOString(),
    };

    setMovements((current) => [...current, newMovement]);

    return true;
  }

  // Menyediakan data dan fungsi Context untuk seluruh children.
  return (
    <IngredientsContext.Provider
      value={{
        ingredients,
        movements,
        addIngredient,
        updateIngredient,
        applyStockMovement,
      }}
    >
      {children}
    </IngredientsContext.Provider>
  );
}

// Custom hook untuk mengakses IngredientsContext.
export function useIngredients() {
  const context = useContext(IngredientsContext);

  // Memastikan hook hanya digunakan di dalam IngredientsProvider.
  if (!context) {
    throw new Error(
      'useIngredients harus digunakan di dalam IngredientsProvider'
    );
  }

  return context;
}
