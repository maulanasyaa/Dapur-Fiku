import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { formatRupiah, resolveIngredients } from '@/lib/hpp-calculation';

import type { Ingredient } from '@/types/ingredient-stock';
import type { RecipeIngredient } from '@/types/hpp-menu';

interface IngredientSectionProps {
  ingredients: Ingredient[];
  ingredientsLoading?: boolean;
  ingredientsError?: string | null;
  onRetryIngredients?: () => void;
  ingredientError?: string;
  selectedIngredientId: string;
  onSelectedIngredientChange: (id: string) => void;
  ingredientQuantity: string;
  onIngredientQuantityChange: (quantity: string) => void;
  recipeIngredients: RecipeIngredient[];
  onAddIngredient: () => void;
  onRemoveIngredient: (ingredientId: string) => void;
}

export function IngredientSection({
  ingredients,
  ingredientsLoading = false,
  ingredientsError,
  onRetryIngredients,
  ingredientError,
  selectedIngredientId,
  onSelectedIngredientChange,
  ingredientQuantity,
  onIngredientQuantityChange,
  recipeIngredients,
  onAddIngredient,
  onRemoveIngredient,
}: IngredientSectionProps) {
  const selectedIngredient = ingredients.find(
    (item) => item.id === selectedIngredientId
  );
  const quantity = Number(ingredientQuantity);
  const quantityInvalid =
    ingredientQuantity.trim() !== '' &&
    (!Number.isFinite(quantity) || quantity <= 0);

  const isDuplicateIngredient = recipeIngredients.some(
    (item) => item.ingredientId === selectedIngredient?.id
  );

  const canAddIngredient =
    Boolean(selectedIngredient) &&
    quantity > 0 &&
    Number.isFinite(quantity) &&
    !isDuplicateIngredient;

  const resolvedLines = resolveIngredients({
    yieldQuantity: 1,
    yieldUnit: '',
    ingredients: recipeIngredients,
    additionalCosts: [],
  });

  const ingredientTotal = resolvedLines.reduce(
    (total, line) => total + line.quantity * line.unitPrice,
    0
  );

  return (
    <section className="space-y-4 border-t pt-5">
      <div>
        <h3 className="font-semibold">Komposisi Bahan Baku</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Pilih bahan yang tersedia di data stok.
        </p>
      </div>

      {ingredientsError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm"
        >
          <p className="font-medium text-destructive">
            Gagal memuat bahan baku
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {ingredientsError}
          </p>
          {onRetryIngredients && (
            <Button
              type="button"
              variant="outline"
              className="mt-3 h-11 sm:h-9"
              onClick={onRetryIngredients}
            >
              Coba lagi
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="ingredient">Pilih Bahan Baku</Label>
            <select
              id="ingredient"
              value={selectedIngredientId}
              onChange={(event) =>
                onSelectedIngredientChange(event.target.value)
              }
              disabled={ingredientsLoading || ingredients.length === 0}
              aria-invalid={Boolean(ingredientError)}
              aria-describedby={
                ingredientError ? 'ingredient-error' : undefined
              }
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50 sm:h-9"
            >
              <option value="">
                {ingredientsLoading
                  ? 'Memuat bahan baku...'
                  : ingredients.length === 0
                    ? 'Belum ada bahan baku'
                    : 'Pilih bahan baku'}
              </option>
              {ingredients.map((ingredient) => (
                <option
                  key={ingredient.id}
                  value={ingredient.id}
                  disabled={recipeIngredients.some(
                    (item) => item.ingredientId === ingredient.id
                  )}
                >
                  {ingredient.name}
                </option>
              ))}
            </select>

            {ingredientError && (
              <p
                id="ingredient-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {ingredientError}
              </p>
            )}

            {!ingredientsLoading &&
              !ingredientsError &&
              ingredients.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Tambahkan bahan baku di halaman Bahan Baku &amp; Stok terlebih
                  dahulu.
                </p>
              )}
          </div>

          {selectedIngredient && (
            <div className="rounded-lg bg-muted p-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">
                  Harga per {selectedIngredient.unit}
                </span>
                <span>{formatRupiah(selectedIngredient.unitPrice)}</span>
              </div>

              <div className="mt-1 flex justify-between gap-3">
                <span className="text-muted-foreground">Stok tersedia</span>
                <span>
                  {selectedIngredient.stock.toLocaleString('id-ID')}{' '}
                  {selectedIngredient.unit}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="ingredientQuantity">Jumlah Penggunaan</Label>
            <Input
              id="ingredientQuantity"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="any"
              value={ingredientQuantity}
              onChange={(event) =>
                onIngredientQuantityChange(event.target.value)
              }
              aria-invalid={quantityInvalid || isDuplicateIngredient}
              aria-describedby={
                quantityInvalid
                  ? 'ingredientQuantity-error'
                  : isDuplicateIngredient
                    ? 'ingredientQuantity-duplicate'
                    : undefined
              }
              className="h-11 sm:h-9"
            />

            {quantityInvalid && (
              <p
                id="ingredientQuantity-error"
                role="alert"
                className="text-xs text-destructive"
              >
                Jumlah penggunaan harus lebih dari 0.
              </p>
            )}

            {isDuplicateIngredient && (
              <p
                id="ingredientQuantity-duplicate"
                className="text-xs text-destructive"
              >
                Bahan sudah ditambahkan.
              </p>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:h-9"
            disabled={!canAddIngredient}
            onClick={onAddIngredient}
          >
            <Plus aria-hidden="true" className="mr-2 size-4" />
            Tambah Bahan
          </Button>
        </>
      )}

      {resolvedLines.map((line) => (
        <div
          key={line.ingredientId}
          className="flex items-center justify-between gap-3 rounded-lg border p-3"
        >
          <div>
            <p className="font-medium">{line.name}</p>
            <p className="text-xs text-muted-foreground">
              {line.quantity} {line.unit} × {formatRupiah(line.unitPrice)}
            </p>
            <p className="mt-1 text-sm font-semibold">
              {formatRupiah(line.quantity * line.unitPrice)}
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 shrink-0 sm:size-9"
            onClick={() => onRemoveIngredient(line.ingredientId)}
            aria-label={`Hapus ${line.name}`}
          >
            <Trash2 aria-hidden="true" className="size-4 text-destructive" />
          </Button>
        </div>
      ))}

      {resolvedLines.length > 0 && (
        <div className="flex justify-between border-t pt-3 font-semibold">
          <span>Total Biaya Bahan</span>
          <span>{formatRupiah(ingredientTotal)}</span>
        </div>
      )}
    </section>
  );
}
