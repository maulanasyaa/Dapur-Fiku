import { useEffect, useState } from 'react';

import { api } from '@/lib/api';

import type { Product, RecipeDetail } from '@/types/hpp-menu';

// Bentuk asli dari BE: Decimal dikembalikan sebagai string.
interface ApiIngredientRef {
  code: string;
  name: string;
  unit: string;
  unitPrice: string;
}

interface ApiRecipeIngredient {
  id: string;
  recipeId: string;
  ingredientId: string;
  quantity: string;
  ingredient?: ApiIngredientRef;
}

interface ApiCostComponent {
  id: string;
  recipeId: string;
  name: string;
  amount: string;
}

interface ApiRecipe {
  id: string;
  productId: string;
  yieldQuantity: string;
  yieldUnit: string;
  ingredients: ApiRecipeIngredient[];
  additionalCosts: ApiCostComponent[];
}

interface ApiProduct {
  id: string;
  name: string;
  category: string;
  price: string;
  recipe: ApiRecipe | null;
}

function toRecipe(api: ApiRecipe): RecipeDetail {
  return {
    id: api.id,
    productId: api.productId,
    yieldQuantity: Number(api.yieldQuantity),
    yieldUnit: api.yieldUnit,
    ingredients: api.ingredients.map((i) => ({
      ingredientId: i.ingredientId,
      quantity: Number(i.quantity),
      // Respons create/update bisa saja belum menyertakan relasi bahan;
      // biarkan kosong agar resolveIngredients menyaringnya dengan aman.
      ingredient: i.ingredient
        ? {
            code: i.ingredient.code,
            name: i.ingredient.name,
            unit: i.ingredient.unit,
            unitPrice: Number(i.ingredient.unitPrice),
          }
        : undefined,
    })),
    additionalCosts: api.additionalCosts.map((c) => ({
      name: c.name,
      amount: Number(c.amount),
    })),
  };
}

function toProduct(api: ApiProduct): Product {
  return {
    id: api.id,
    name: api.name,
    category: api.category,
    price: Number(api.price),
    recipe: api.recipe ? toRecipe(api.recipe) : undefined,
  };
}

function errorMessage(err: unknown, fallback: string) {
  return err instanceof Error ? err.message : fallback;
}

async function fetchProducts(signal?: AbortSignal) {
  const { data } = await api.get<ApiProduct[]>('/products', { signal });
  return data.map(toProduct);
}

export function useHppMenu() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetchProducts(controller.signal)
      .then((mapped) => {
        if (controller.signal.aborted) return;
        setProducts(mapped);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(errorMessage(err, 'Gagal memuat daftar menu.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [retryKey]);

  function retry() {
    setIsLoading(true);
    setError(null);
    setRetryKey((key) => key + 1);
  }

  // Refetch ulang dari server — dipakai setelah mutasi (create/delete)
  // agar daftar selalu sinkron dengan sumber data sebenarnya.
  async function refreshProducts() {
    const mapped = await fetchProducts();
    setProducts(mapped);
    setError(null);
    return mapped;
  }

  async function addProduct(
    productData: Omit<Product, 'id'>,
    recipeData: RecipeDetail
  ) {
    const { data } = await api.post<ApiProduct>('/products', {
      name: productData.name,
      category: productData.category,
      price: productData.price,
      recipe: {
        yieldQuantity: recipeData.yieldQuantity,
        yieldUnit: recipeData.yieldUnit,
        ingredients: recipeData.ingredients.map((i) => ({
          ingredientId: i.ingredientId,
          quantity: i.quantity,
        })),
        additionalCosts: recipeData.additionalCosts,
      },
    });
    const created = toProduct(data);
    setProducts((current) => [...current, created]);
    return created;
  }

  async function updateProductPrice(id: string, price: number) {
    const { data } = await api.patch<ApiProduct>(`/products/${id}`, { price });
    const updated = toProduct(data);
    setProducts((current) =>
      current.map((p) => (p.id === id ? updated : p))
    );
    return updated;
  }

  async function deleteProduct(id: string) {
    await api.delete(`/products/${id}`);
    setProducts((current) => current.filter((p) => p.id !== id));
  }

  return {
    products,
    isLoading,
    error,
    retry,
    refreshProducts,
    addProduct,
    updateProductPrice,
    deleteProduct,
  };
}
