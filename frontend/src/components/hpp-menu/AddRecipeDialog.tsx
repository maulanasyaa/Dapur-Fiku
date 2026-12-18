import { useState } from 'react';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { CostSection } from '@/components/hpp-menu/CostSection';
import { IngredientSection } from '@/components/hpp-menu/IngredientSection';
import { SummarySection } from '@/components/hpp-menu/SummarySection';

// Mengambil data bahan baku dari Context.
import { useIngredients } from '@/providers/IngredientsContext';

import { resolveIngredients } from '@/lib/hpp-calculation';

import type {
  Product,
  RecipeDetail,
  RecipeIngredient,
  CostComponent,
} from '@/types/hpp-menu';

interface AddRecipeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (
    product: Omit<Product, 'id'>,
    recipe: RecipeDetail
  ) => Promise<void>;
}

type FormErrors = Partial<
  Record<
    | 'productName'
    | 'category'
    | 'yieldQuantity'
    | 'yieldUnit'
    | 'price'
    | 'ingredients',
    string
  >
>;

const costOptions = ['Kemasan', 'Utilitas', 'Tenaga Kerja'];

export default function AddRecipeDialog({
  open,
  onOpenChange,
  onSave,
}: AddRecipeDialogProps) {
  // Mengambil data bahan baku terbaru dari IngredientsContext.
  const {
    ingredients,
    isLoading: ingredientsLoading,
    error: ingredientsError,
    refresh: refreshIngredients,
  } = useIngredients();

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Makanan');
  const [yieldQuantity, setYieldQuantity] = useState('1');
  const [yieldUnit, setYieldUnit] = useState('potong');
  const [price, setPrice] = useState('');

  const [selectedIngredientId, setSelectedIngredientId] = useState('');
  const [ingredientQuantity, setIngredientQuantity] = useState('1');
  const [recipeIngredients, setRecipeIngredients] = useState<
    RecipeIngredient[]
  >([]);

  const [selectedCostName, setSelectedCostName] = useState('');
  const [costAmount, setCostAmount] = useState('');
  const [additionalCosts, setAdditionalCosts] = useState<CostComponent[]>([]);

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Menampilkan pilihan biaya yang belum ditambahkan.
  const availableCosts = costOptions.filter(
    (name) => !additionalCosts.some((cost) => cost.name === name)
  );

  const yieldValue = Number(yieldQuantity);

  // Menghitung total biaya seluruh bahan berdasarkan harga terbaru.
  const ingredientTotal = resolveIngredients({
    yieldQuantity: 1,
    yieldUnit: '',
    ingredients: recipeIngredients,
    additionalCosts: [],
  }).reduce((total, line) => total + line.quantity * line.unitPrice, 0);

  // Menghitung total biaya tambahan.
  const additionalCostTotal = additionalCosts.reduce(
    (total, cost) => total + cost.amount,
    0
  );

  function clearError(key: keyof FormErrors) {
    setErrors((current) => {
      if (!current[key]) return current;
      return { ...current, [key]: undefined };
    });
  }

  // Menambahkan bahan baku ke dalam komposisi resep.
  function handleAddIngredient() {
    const selected = ingredients.find(
      (item) => item.id === selectedIngredientId
    );
    const quantity = Number(ingredientQuantity);

    if (!selected || quantity <= 0 || !Number.isFinite(quantity)) return;

    // Mencegah bahan baku yang sama ditambahkan dua kali.
    if (recipeIngredients.some((item) => item.ingredientId === selected.id)) {
      return;
    }

    // Simpan snapshot bahan lengkap agar bisa ditampilkan & dihitung,
    // konsisten dengan bentuk data yang dikembalikan BE.
    setRecipeIngredients((current) => [
      ...current,
      {
        ingredientId: selected.id,
        quantity,
        ingredient: {
          code: selected.code,
          name: selected.name,
          unit: selected.unit,
          unitPrice: selected.unitPrice,
        },
      },
    ]);

    clearError('ingredients');
    setSelectedIngredientId('');
    setIngredientQuantity('1');
  }

  // Menghapus bahan baku dari komposisi resep.
  function handleRemoveIngredient(ingredientId: string) {
    setRecipeIngredients((current) =>
      current.filter((item) => item.ingredientId !== ingredientId)
    );
  }

  // Menambahkan komponen biaya tambahan ke dalam resep.
  function handleAddCost() {
    const amount = Number(costAmount);

    if (
      !selectedCostName ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !availableCosts.includes(selectedCostName)
    ) {
      return;
    }

    setAdditionalCosts((current) => [
      ...current,
      { name: selectedCostName, amount },
    ]);

    setSelectedCostName('');
    setCostAmount('');
  }

  // Menghapus komponen biaya tambahan.
  function handleRemoveCost(name: string) {
    setAdditionalCosts((current) =>
      current.filter((cost) => cost.name !== name)
    );
  }

  // Mengembalikan seluruh input ke kondisi awal.
  function resetForm() {
    setProductName('');
    setCategory('Makanan');
    setYieldQuantity('1');
    setYieldUnit('potong');
    setPrice('');

    setSelectedIngredientId('');
    setIngredientQuantity('1');
    setRecipeIngredients([]);

    setSelectedCostName('');
    setCostAmount('');
    setAdditionalCosts([]);

    setErrors({});
    setSaveError(null);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSaving) return;
    if (!nextOpen) resetForm();
    onOpenChange(nextOpen);
  }

  function validate(): FormErrors {
    const nextErrors: FormErrors = {};

    if (!productName.trim()) {
      nextErrors.productName = 'Nama menu wajib diisi.';
    }
    if (!category.trim()) {
      nextErrors.category = 'Kategori menu wajib diisi.';
    }
    if (!yieldUnit.trim()) {
      nextErrors.yieldUnit = 'Satuan hasil wajib diisi.';
    }
    if (!Number.isFinite(yieldValue) || yieldValue <= 0) {
      nextErrors.yieldQuantity =
        'Jumlah hasil produksi harus lebih dari 0.';
    }
    if (
      price.trim() !== '' &&
      (!Number.isFinite(Number(price)) || Number(price) < 0)
    ) {
      nextErrors.price = 'Harga jual harus angka 0 atau lebih.';
    }
    if (recipeIngredients.length === 0) {
      nextErrors.ingredients = 'Tambahkan minimal 1 bahan baku.';
    }

    return nextErrors;
  }

  // Menyimpan informasi menu dan komposisi resep.
  async function handleSave() {
    if (isSaving) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    setSaveError(null);

    if (Object.keys(nextErrors).length > 0) {
      const firstId = (
        [
          'productName',
          'category',
          'yieldQuantity',
          'yieldUnit',
          'price',
          'ingredient',
        ] as const
      ).find((id) =>
        id === 'ingredient'
          ? Boolean(nextErrors.ingredients)
          : Boolean(nextErrors[id])
      );

      if (firstId) {
        requestAnimationFrame(() => {
          document.getElementById(firstId)?.focus();
        });
      }
      return;
    }

    setIsSaving(true);

    try {
      await onSave(
        {
          name: productName.trim(),
          category: category.trim(),
          price: price.trim() === '' ? 0 : Number(price),
        },
        {
          yieldQuantity: yieldValue,
          yieldUnit: yieldUnit.trim(),
          ingredients: recipeIngredients,
          additionalCosts,
        }
      );

      resetForm();
      onOpenChange(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gagal menyimpan resep.';
      setSaveError(message);
      toast.error('Gagal menyimpan resep', { description: message });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
        aria-busy={isSaving}
      >
        <DialogHeader className="border-b border-border px-5 py-5 pr-14 text-left sm:px-6 sm:pr-14">
          <DialogTitle>Tambah Resep / Menu Baru</DialogTitle>
          <DialogDescription>
            Masukkan informasi menu dan komposisi bahan produksinya.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          <section className="space-y-4">
            <h3 className="font-semibold">Informasi Menu</h3>

            <div className="space-y-2">
              <Label htmlFor="productName">Nama Menu</Label>
              <Input
                id="productName"
                placeholder="Contoh: Brownies Mini"
                value={productName}
                onChange={(event) => {
                  setProductName(event.target.value);
                  clearError('productName');
                }}
                aria-invalid={Boolean(errors.productName)}
                aria-describedby={
                  errors.productName ? 'productName-error' : undefined
                }
                className="h-11 sm:h-9"
              />
              {errors.productName && (
                <p
                  id="productName-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.productName}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Kategori Menu</Label>
              <Input
                id="category"
                placeholder="Contoh: Makanan, Minuman, Camilan"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  clearError('category');
                }}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={
                  errors.category ? 'category-error' : undefined
                }
                className="h-11 sm:h-9"
              />
              {errors.category && (
                <p
                  id="category-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.category}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="yieldQuantity">Jumlah Hasil Produksi</Label>
                <Input
                  id="yieldQuantity"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="any"
                  value={yieldQuantity}
                  onChange={(event) => {
                    setYieldQuantity(event.target.value);
                    clearError('yieldQuantity');
                  }}
                  aria-invalid={Boolean(errors.yieldQuantity)}
                  aria-describedby={
                    errors.yieldQuantity
                      ? 'yieldQuantity-error'
                      : undefined
                  }
                  className="h-11 sm:h-9"
                />
                {errors.yieldQuantity && (
                  <p
                    id="yieldQuantity-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {errors.yieldQuantity}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="yieldUnit">Satuan</Label>
                <Input
                  id="yieldUnit"
                  placeholder="Contoh: potong"
                  value={yieldUnit}
                  onChange={(event) => {
                    setYieldUnit(event.target.value);
                    clearError('yieldUnit');
                  }}
                  aria-invalid={Boolean(errors.yieldUnit)}
                  aria-describedby={
                    errors.yieldUnit ? 'yieldUnit-error' : undefined
                  }
                  className="h-11 sm:h-9"
                />
                {errors.yieldUnit && (
                  <p
                    id="yieldUnit-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {errors.yieldUnit}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">
                Harga Jual per {yieldUnit.trim() || 'unit'}
              </Label>
              <Input
                id="price"
                type="number"
                inputMode="numeric"
                min="0"
                step="any"
                placeholder="Contoh: 25000"
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value);
                  clearError('price');
                }}
                aria-invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? 'price-error' : 'price-help'}
                className="h-11 sm:h-9"
              />
              {errors.price ? (
                <p
                  id="price-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.price}
                </p>
              ) : (
                <p id="price-help" className="text-xs text-muted-foreground">
                  Boleh dikosongkan dan diatur nanti di lembar kerja.
                </p>
              )}
            </div>
          </section>

          <IngredientSection
            ingredients={ingredients}
            ingredientsLoading={ingredientsLoading}
            ingredientsError={ingredientsError}
            onRetryIngredients={() => void refreshIngredients()}
            ingredientError={
              recipeIngredients.length === 0
                ? errors.ingredients
                : undefined
            }
            selectedIngredientId={selectedIngredientId}
            onSelectedIngredientChange={(id) => {
              setSelectedIngredientId(id);
              clearError('ingredients');
            }}
            ingredientQuantity={ingredientQuantity}
            onIngredientQuantityChange={setIngredientQuantity}
            recipeIngredients={recipeIngredients}
            onAddIngredient={handleAddIngredient}
            onRemoveIngredient={handleRemoveIngredient}
          />

          <CostSection
            availableCosts={availableCosts}
            selectedCostName={selectedCostName}
            onSelectedCostChange={setSelectedCostName}
            costAmount={costAmount}
            onCostAmountChange={setCostAmount}
            additionalCosts={additionalCosts}
            onAddCost={handleAddCost}
            onRemoveCost={handleRemoveCost}
          />

          <SummarySection
            ingredientTotal={ingredientTotal}
            additionalCostTotal={additionalCostTotal}
            yieldQuantity={
              Number.isFinite(yieldValue) && yieldValue > 0
                ? yieldValue
                : undefined
            }
            yieldUnit={yieldUnit.trim() || undefined}
          />
        </div>

        <div className="border-t border-border bg-muted/30 px-5 py-4 sm:px-6">
          {saveError && (
            <p
              role="alert"
              className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {saveError}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:h-9 sm:w-auto"
              disabled={isSaving}
              onClick={() => handleOpenChange(false)}
            >
              Batal
            </Button>

            <Button
              type="button"
              className="h-11 w-full sm:h-9 sm:w-auto"
              disabled={isSaving}
              onClick={() => void handleSave()}
            >
              {isSaving ? 'Menyimpan...' : 'Simpan Resep'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
