import { useState } from 'react';
import { Trash2, Plus } from 'lucide-react';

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

import { ingredients } from '@/data/ingredients';
import { formatRupiah } from '@/lib/hpp-calculation';

import type {
  Product,
  RecipeDetail,
  RecipeIngredient,
  CostComponent,
} from '@/types/hpp-menu';

interface AddRecipeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (product: Omit<Product, 'id'>, recipe: RecipeDetail) => void;
}

export default function AddRecipeDialog({
  open,
  onOpenChange,
  onSave,
}: AddRecipeDialogProps) {
  // State informasi menu
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Kue Loyang');
  const [yieldQuantity, setYieldQuantity] = useState('1');
  const [yieldUnit, setYieldUnit] = useState('potong');

  // State komposisi bahan baku
  const [selectedIngredientId, setSelectedIngredientId] = useState('');
  const [ingredientQuantity, setIngredientQuantity] = useState('1');
  const [recipeIngredients, setRecipeIngredients] = useState<
    RecipeIngredient[]
  >([]);

  // State biaya produksi tambahan
  const [selectedCostName, setSelectedCostName] = useState('Kemasan');
  const [costAmount, setCostAmount] = useState('');
  const [additionalCosts, setAdditionalCosts] = useState<CostComponent[]>([]);

  const selectedIngredient = ingredients.find(
    (ingredient) => ingredient.id === Number(selectedIngredientId)
  );

  const isDuplicate = recipeIngredients.some(
    (item) => item.name === selectedIngredient?.name
  );

  const quantity = Number(ingredientQuantity);

  const canAddIngredient =
    selectedIngredient &&
    quantity > 0 &&
    Number.isFinite(quantity) &&
    quantity <= selectedIngredient.stock &&
    !isDuplicate;

  // Total biaya bahan baku
  const ingredientTotal = recipeIngredients.reduce(
    (total, item) => total + item.quantity * item.unitPrice,
    0
  );

  // Total biaya tambahan
  const additionalCostTotal = additionalCosts.reduce(
    (total, cost) => total + cost.amount,
    0
  );

  const availableCostNames = ['Kemasan', 'Utilitas', 'Tenaga Kerja'];

  // Tambah bahan baku
  function handleAddIngredient() {
    if (!selectedIngredient || !canAddIngredient) return;

    const newIngredient: RecipeIngredient = {
      name: selectedIngredient.name,
      quantity,
      unit: selectedIngredient.unit,
      unitPrice: selectedIngredient.unitPrice,
    };

    setRecipeIngredients((current) => [...current, newIngredient]);

    setSelectedIngredientId('');
    setIngredientQuantity('1');
  }

  // Hapus bahan baku
  function handleRemoveIngredient(name: string) {
    setRecipeIngredients((current) =>
      current.filter((item) => item.name !== name)
    );
  }

  // Tambah biaya tambahan

  function handleAddCost() {
    const amount = Number(costAmount);

    if (
      !selectedCostName ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      additionalCosts.some((cost) => cost.name === selectedCostName)
    ) {
      return;
    }

    setAdditionalCosts((current) => [
      ...current,
      { name: selectedCostName, amount },
    ]);

    const nextCost = availableCostNames.find(
      (name) =>
        name !== selectedCostName &&
        !additionalCosts.some((cost) => cost.name === name)
    );

    setSelectedCostName(nextCost ?? '');
    setCostAmount('');
  }

  // Hapus biaya tambahan
  function handleRemoveCost(name: string) {
    setAdditionalCosts((current) =>
      current.filter((cost) => cost.name !== name)
    );
  }

  // Simpan resep baru
  function handleSave() {
    const quantity = Number(yieldQuantity);

    if (
      !productName.trim() ||
      !category ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !yieldUnit.trim() ||
      recipeIngredients.length === 0
    ) {
      return;
    }

    const newProduct = {
      name: productName.trim(),
      category,
    };

    const newRecipe: RecipeDetail = {
      yieldQuantity: quantity,
      yieldUnit: yieldUnit.trim(),
      ingredients: recipeIngredients,
      additionalCosts,
    };

    onSave(newProduct, newRecipe);

    // Reset seluruh form
    setProductName('');
    setCategory('Kue Loyang');
    setYieldQuantity('1');
    setYieldUnit('potong');

    setSelectedIngredientId('');
    setIngredientQuantity('1');
    setRecipeIngredients([]);

    setSelectedCostName('Kemasan');
    setCostAmount('');
    setAdditionalCosts([]);

    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tambah Resep / Menu Baru</DialogTitle>

          <DialogDescription>
            Masukkan informasi menu dan komposisi bahan produksinya.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informasi Menu */}
          <div className="space-y-4">
            <h3 className="font-semibold">Informasi Menu</h3>

            <div className="space-y-2">
              <Label htmlFor="productName">Nama Menu</Label>
              <Input
                id="productName"
                placeholder="Contoh: Brownies Mini"
                value={productName}
                onChange={(event) => setProductName(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Kategori Menu</Label>
              <select
                id="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="Kue Loyang">Kue Loyang</option>
                <option value="Pastry & Roti">Pastry & Roti</option>
                <option value="Kue Kering">Kue Kering</option>
                <option value="Dessert">Dessert</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="yieldQuantity">Jumlah Hasil Produksi</Label>
                <Input
                  id="yieldQuantity"
                  type="number"
                  min="1"
                  value={yieldQuantity}
                  onChange={(event) => setYieldQuantity(event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="yieldUnit">Satuan</Label>
                <Input
                  id="yieldUnit"
                  placeholder="Contoh: potong"
                  value={yieldUnit}
                  onChange={(event) => setYieldUnit(event.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Komposisi Bahan Baku */}
          <div className="space-y-4 border-t pt-5">
            <div>
              <h3 className="font-semibold">Komposisi Bahan Baku</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Pilih bahan yang sudah tersedia di data stok.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ingredient">Pilih Bahan Baku</Label>

              <select
                id="ingredient"
                value={selectedIngredientId}
                onChange={(event) =>
                  setSelectedIngredientId(event.target.value)
                }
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
                  <span className="font-medium">
                    {formatRupiah(selectedIngredient.unitPrice)}
                  </span>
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
                onChange={(event) => setIngredientQuantity(event.target.value)}
              />

              {selectedIngredient && quantity > selectedIngredient.stock && (
                <p className="text-xs text-destructive">
                  Jumlah penggunaan melebihi stok yang tersedia.
                </p>
              )}

              {isDuplicate && (
                <p className="text-xs text-destructive">
                  Bahan ini sudah ditambahkan ke resep.
                </p>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={!canAddIngredient}
              onClick={handleAddIngredient}
            >
              <Plus className="mr-2 size-4" />
              Tambah Bahan
            </Button>

            {recipeIngredients.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold">Bahan yang Digunakan</h4>

                {recipeIngredients.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.quantity} {item.unit} ×{' '}
                        {formatRupiah(item.unitPrice)}
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {formatRupiah(item.quantity * item.unitPrice)}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveIngredient(item.name)}
                      aria-label={`Hapus ${item.name}`}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                ))}

                <div className="flex justify-between border-t pt-3 font-semibold">
                  <span>Total Biaya Bahan</span>
                  <span>{formatRupiah(ingredientTotal)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Biaya Produksi Tambahan */}
          <div className="space-y-4 border-t pt-5">
            <div>
              <h3 className="font-semibold">Biaya Produksi Tambahan</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Masukkan biaya di luar bahan baku.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="costName">Jenis Biaya</Label>

              <select
                id="costName"
                value={selectedCostName}
                onChange={(event) => setSelectedCostName(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {availableCostNames
                  .filter(
                    (name) =>
                      !additionalCosts.some((cost) => cost.name === name)
                  )
                  .map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="costAmount">Nominal Biaya (Rp)</Label>

              <Input
                id="costAmount"
                type="number"
                min="1"
                placeholder="Contoh: 50000"
                value={costAmount}
                onChange={(event) => setCostAmount(event.target.value)}
              />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={
                !selectedCostName ||
                !costAmount ||
                !Number.isFinite(Number(costAmount)) ||
                Number(costAmount) <= 0
              }
              onClick={handleAddCost}
            >
              <Plus className="mr-2 size-4" />
              Tambah Biaya
            </Button>

            {additionalCosts.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold">Daftar Biaya Tambahan</h4>

                {additionalCosts.map((cost) => (
                  <div
                    key={cost.name}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3"
                  >
                    <div>
                      <p className="font-medium">{cost.name}</p>
                      <p className="text-sm font-semibold">
                        {formatRupiah(cost.amount)}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus biaya ${cost.name}`}
                      onClick={() => handleRemoveCost(cost.name)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                ))}

                <div className="flex justify-between border-t pt-3 font-semibold">
                  <span>Total Biaya Tambahan</span>
                  <span>{formatRupiah(additionalCostTotal)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Ringkasan Biaya Produksi */}
          <div className="space-y-2 rounded-lg bg-muted p-4">
            <h3 className="font-semibold">Ringkasan Biaya Produksi</h3>

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Total Bahan Baku</span>
              <span>{formatRupiah(ingredientTotal)}</span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Biaya Tambahan</span>
              <span>{formatRupiah(additionalCostTotal)}</span>
            </div>

            <div className="flex justify-between border-t pt-3 font-semibold">
              <span>Total Biaya Produksi</span>
              <span>{formatRupiah(ingredientTotal + additionalCostTotal)}</span>
            </div>
          </div>
        </div>

        {/* Tombol Aksi */}
        <div className="flex justify-end gap-2 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>

          <Button
            type="button"
            disabled={
              !productName.trim() ||
              !yieldUnit.trim() ||
              !Number.isFinite(Number(yieldQuantity)) ||
              Number(yieldQuantity) <= 0 ||
              recipeIngredients.length === 0
            }
            onClick={handleSave}
          >
            Simpan Resep
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
