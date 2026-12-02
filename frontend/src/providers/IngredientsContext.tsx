import { createContext, useContext, useEffect, useState } from 'react';

import { api } from '@/lib/api';

import type { Ingredient, StockMovement } from '@/types/ingredient-stock';

// Tipe hasil dari BE: Decimal dikembalikan sebagai string.
interface ApiIngredient {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  unitPrice: string;
  stock: string;
  minimumStock: string;
}

interface ApiStockMovement {
  id: string;
  ingredientId: string;
  type: 'in' | 'out' | 'adjustment';
  quantity: string;
  note: string | null;
  date: string;
  ingredient?: {
    code: string;
    name: string;
    unit: string;
  };
}

function toIngredient(data: ApiIngredient): Ingredient {
  return {
    id: data.id,
    code: data.code,
    name: data.name,
    category: data.category,
    unit: data.unit,
    unitPrice: Number(data.unitPrice),
    stock: Number(data.stock),
    minimumStock: Number(data.minimumStock),
  };
}

function toMovement(data: ApiStockMovement): StockMovement {
  return {
    id: data.id,
    ingredientId: data.ingredientId,
    type: data.type,
    quantity: Number(data.quantity),
    note: data.note ?? '',
    date: data.date,
    ingredient: data.ingredient,
  };
}

interface IngredientsContextType {
  ingredients: Ingredient[];
  movements: StockMovement[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addIngredient: (data: Omit<Ingredient, 'id'>) => Promise<void>;
  updateIngredient: (id: string, data: Partial<Ingredient>) => Promise<void>;
  deleteIngredient: (id: string) => Promise<void>;
  applyStockMovement: (data: Omit<StockMovement, 'id' | 'date'>) => Promise<boolean>;
}

const IngredientsContext = createContext<IngredientsContextType | null>(null);

export function IngredientsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadIngredients() {
    try {
      const { data } = await api.get<ApiIngredient[]>('/ingredients');
      setIngredients(data.map(toIngredient));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat bahan baku.');
    } finally {
      setIsLoading(false);
    }
  }

  async function loadMovements() {
    try {
      const { data } = await api.get<ApiStockMovement[]>('/ingredients/movements');
      setMovements(data.map(toMovement));
    } catch {
      // abaikan — movements bersifat opsional
    }
  }

  // Load ulang dari server. Dipanggil saat provider mount dan saat
  // halaman dibuka, agar data selalu segar (tidak butuh reload manual).
  async function refresh() {
    setIsLoading(true);
    await Promise.all([loadIngredients(), loadMovements()]);
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addIngredient(data: Omit<Ingredient, 'id'>) {
    const { data: created } = await api.post<ApiIngredient>('/ingredients', data);
    setIngredients((current) => [...current, toIngredient(created)]);
  }

  async function updateIngredient(id: string, data: Partial<Ingredient>) {
    const { data: updated } = await api.patch<ApiIngredient>(
      `/ingredients/${id}`,
      data
    );
    setIngredients((current) =>
      current.map((item) => (item.id === id ? toIngredient(updated) : item))
    );
  }

  async function deleteIngredient(id: string) {
    await api.delete(`/ingredients/${id}`);
    setIngredients((current) => current.filter((item) => item.id !== id));
    setMovements((current) =>
      current.filter((item) => item.ingredientId !== id)
    );
  }

  async function applyStockMovement(data: Omit<StockMovement, 'id' | 'date'>) {
    try {
      const { data: created } = await api.post<ApiStockMovement>(
        `/ingredients/${data.ingredientId}/movements`,
        data
      );
      const movement = toMovement(created);
      setMovements((current) => [movement, ...current]);

      setIngredients((current) =>
        current.map((item) => {
          if (item.id !== movement.ingredientId) return item;
          let newStock = item.stock;
          if (movement.type === 'in') newStock += movement.quantity;
          else if (movement.type === 'out') newStock -= movement.quantity;
          else newStock = movement.quantity;
          return { ...item, stock: newStock };
        })
      );
      return true;
    } catch {
      return false;
    }
  }

  return (
    <IngredientsContext.Provider
      value={{
        ingredients,
        movements,
        isLoading,
        error,
        refresh,
        addIngredient,
        updateIngredient,
        deleteIngredient,
        applyStockMovement,
      }}
    >
      {children}
    </IngredientsContext.Provider>
  );
}

export function useIngredients() {
  const context = useContext(IngredientsContext);
  if (!context) {
    throw new Error('useIngredients harus digunakan di dalam IngredientsProvider');
  }
  return context;
}
