import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { formatRupiah } from '@/lib/hpp-calculation';

import type { Ingredient, RecipeIngredient } from '@/types/hpp-menu';

interface IngredientSectionProps {
  ingredients: Ingredient[];
  selectedIngredientId: string;
  onSelectedIngredientChange: (id: string) => void;
  ingredientQuantity: string;
  onIngredientQuantityChange: (quantity: string) => void;
  recipeIngredients: RecipeIngredient[];
  onAddIngredient: () => void;
  onRemoveIngredient: (name: string) => void;
}

export function IngredientSection({
  ingredients,
  selectedIngredientId,
  onSelectedIngredientChange,
  ingredientQuantity,
  onIngredientQuantityChange,
  recipeIngredients,
  onAddIngredient,
  onRemoveIngredient,
}: IngredientSectionProps) {
  const selectedIngredient = ingredients.find(
    (item) => item.id === Number(selectedIngredientId)
  );
  const quantity = Number(ingredientQuantity);

  const isDuplicateIngredient = recipeIngredients.some(
    (item) => item.name === selectedIngredient?.name
  );

  const canAddIngredient =
    selectedIngredient &&
    quantity > 0 &&
    Number.isFinite(quantity) &&
    quantity <= selectedIngredient.stock &&
    !isDuplicateIngredient;

  const ingredientTotal = recipeIngredients.reduce(
    (total, item) => total + item.quantity * item.unitPrice,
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

      <div className="space-y-2">
        <Label htmlFor="ingredient">Pilih Bahan Baku</Label>
        <select
          id="ingredient"
          value={selectedIngredientId}
          onChange={(event) => onSelectedIngredientChange(event.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Pilih bahan baku</option>
          {ingredients.map((ingredient) => (
            <option
              key={ingredient.id}
              value={ingredient.id}
              disabled={
                recipeIngredients.some(
                  (item) => item.name === ingredient.name
                ) || ingredient.stock <= 0
              }
            >
              {ingredient.name}
            </option>
          ))}
        </select>
      </div>

      {selectedIngredient && (
        <div className="rounded-lg bg-muted p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">
              Harga per {selectedIngredient.unit}
            </span>
            <span>{formatRupiah(selectedIngredient.unitPrice)}</span>
          </div>

          <div className="mt-1 flex justify-between">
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
          min="0.01"
          step="any"
          value={ingredientQuantity}
          onChange={(event) => onIngredientQuantityChange(event.target.value)}
        />

        {selectedIngredient && quantity > selectedIngredient.stock && (
          <p className="text-xs text-destructive">
            Jumlah penggunaan melebihi stok.
          </p>
        )}

        {isDuplicateIngredient && (
          <p className="text-xs text-destructive">
            Bahan sudah ditambahkan.
          </p>
        )}
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={!canAddIngredient}
        onClick={onAddIngredient}
      >
        <Plus className="mr-2 size-4" />
        Tambah Bahan
      </Button>

      {recipeIngredients.map((item) => (
        <div
          key={item.name}
          className="flex items-center justify-between gap-3 rounded-lg border p-3"
        >
          <div>
            <p className="font-medium">{item.name}</p>
            <p className="text-xs text-muted-foreground">
              {item.quantity} {item.unit} × {formatRupiah(item.unitPrice)}
            </p>
            <p className="mt-1 text-sm font-semibold">
              {formatRupiah(item.quantity * item.unitPrice)}
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onRemoveIngredient(item.name)}
            aria-label={`Hapus ${item.name}`}
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </div>
      ))}

      {recipeIngredients.length > 0 && (
        <div className="flex justify-between border-t pt-3 font-semibold">
          <span>Total Biaya Bahan</span>
          <span>{formatRupiah(ingredientTotal)}</span>
        </div>
      )}
    </section>
  );
}
