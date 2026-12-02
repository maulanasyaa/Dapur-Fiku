import { useState } from 'react';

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
  onSave: (product: Omit<Product, 'id'>, recipe: RecipeDetail) => void;
}

const costOptions = ['Kemasan', 'Utilitas', 'Tenaga Kerja'];

export default function AddRecipeDialog({
  open,
  onOpenChange,
  onSave,
}: AddRecipeDialogProps) {
  // Mengambil data bahan baku terbaru dari IngredientsContext.
  const { ingredients } = useIngredients();

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Kue Loyang');
  const [yieldQuantity, setYieldQuantity] = useState('1');
  const [yieldUnit, setYieldUnit] = useState('potong');

  const [selectedIngredientId, setSelectedIngredientId] = useState('');
  const [ingredientQuantity, setIngredientQuantity] = useState('1');
  const [recipeIngredients, setRecipeIngredients] = useState<
    RecipeIngredient[]
  >([]);

  const [selectedCostName, setSelectedCostName] = useState('');
  const [costAmount, setCostAmount] = useState('');
  const [additionalCosts, setAdditionalCosts] = useState<CostComponent[]>([]);

  // Menampilkan pilihan biaya yang belum ditambahkan.
  const availableCosts = costOptions.filter(
    (name) => !additionalCosts.some((cost) => cost.name === name)
  );

  const yieldValue = Number(yieldQuantity);

  // Memastikan data resep memenuhi persyaratan sebelum disimpan.
  const canSave =
    productName.trim() !== '' &&
    yieldUnit.trim() !== '' &&
    Number.isFinite(yieldValue) &&
    yieldValue > 0 &&
    recipeIngredients.length > 0;

  // Menghitung total biaya seluruh bahan berdasarkan harga terbaru.
  const ingredientTotal = resolveIngredients(
    {
      yieldQuantity: 1,
      yieldUnit: '',
      ingredients: recipeIngredients,
      additionalCosts: [],
    },
    ingredients
  ).reduce((total, line) => total + line.quantity * line.unitPrice, 0);

  // Menghitung total biaya tambahan.
  const additionalCostTotal = additionalCosts.reduce(
    (total, cost) => total + cost.amount,
    0
  );

  // Menambahkan bahan baku ke dalam komposisi resep.
  function handleAddIngredient() {
    const selected = ingredients.find(
      (item) => item.id === Number(selectedIngredientId)
    );
    const quantity = Number(ingredientQuantity);

    if (!selected || quantity <= 0 || !Number.isFinite(quantity)) return;
    if (quantity > selected.stock) return;

    // Mencegah bahan baku yang sama ditambahkan dua kali.
    if (recipeIngredients.some((item) => item.ingredientId === selected.id)) {
      return;
    }

    setRecipeIngredients((current) => [
      ...current,
      {
        ingredientId: selected.id,
        quantity,
      },
    ]);

    setSelectedIngredientId('');
    setIngredientQuantity('1');
  }

  // Menghapus bahan baku dari komposisi resep.
  function handleRemoveIngredient(ingredientId: number) {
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

  // Menyimpan informasi menu dan komposisi resep.
  function handleSave() {
    if (!canSave) return;

    onSave(
      {
        name: productName.trim(),
        category,
        price: 0,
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
  }

  // Mengembalikan seluruh input ke kondisi awal.
  function resetForm() {
    setProductName('');
    setCategory('Kue Loyang');
    setYieldQuantity('1');
    setYieldUnit('potong');

    setSelectedIngredientId('');
    setIngredientQuantity('1');
    setRecipeIngredients([]);

    setSelectedCostName('');
    setCostAmount('');
    setAdditionalCosts([]);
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
          <section className="space-y-4">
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
          </section>

          <IngredientSection
            ingredients={ingredients}
            selectedIngredientId={selectedIngredientId}
            onSelectedIngredientChange={setSelectedIngredientId}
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
          />
        </div>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>

          <Button type="button" disabled={!canSave} onClick={handleSave}>
            Simpan Resep
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
