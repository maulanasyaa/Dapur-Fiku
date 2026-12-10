import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import type { Ingredient } from '@/types/ingredient-stock';

interface IngredientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: Omit<Ingredient, 'id'>) => void | Promise<void>;
  ingredient?: Ingredient | null;
}

export default function IngredientDialog({
  open,
  onOpenChange,
  onSave,
  ingredient,
}: IngredientDialogProps) {
  const [form, setForm] = useState({
    code: '',
    name: '',
    category: '',
    unit: 'gram',
    unitPrice: '',
    stock: '',
    minimumStock: '',
  });

  useEffect(() => {
    if (ingredient) {
      setForm({
        code: ingredient.code,
        name: ingredient.name,
        category: ingredient.category,
        unit: ingredient.unit,
        unitPrice: String(ingredient.unitPrice),
        stock: String(ingredient.stock),
        minimumStock: String(ingredient.minimumStock),
      });
    } else {
      setForm({
        code: '',
        name: '',
        category: '',
        unit: 'gram',
        unitPrice: '',
        stock: '',
        minimumStock: '',
      });
    }
  }, [ingredient, open]);

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const unitPrice = Number(form.unitPrice);
    const stock = Number(form.stock);
    const minimumStock = Number(form.minimumStock);

    if (
      !form.name.trim() ||
      !form.category.trim() ||
      !Number.isFinite(unitPrice) ||
      !Number.isFinite(stock) ||
      !Number.isFinite(minimumStock) ||
      unitPrice < 0 ||
      stock < 0 ||
      minimumStock < 0
    ) {
      return;
    }

    onSave({
      // Saat tambah, kode dihilangkan agar backend membuat otomatis.
      // Saat edit, kode ikut dikirim (identitas tetap).
      ...(ingredient ? { code: form.code.trim() } : {}),
      name: form.name.trim(),
      category: form.category.trim(),
      unit: form.unit,
      unitPrice,
      stock,
      minimumStock,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {ingredient ? 'Edit Bahan Baku' : 'Tambah Bahan Baku'}
          </DialogTitle>
          <DialogDescription>
            Lengkapi informasi bahan baku dan persediaannya.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {ingredient ? (
            <div className="space-y-2">
              <Label htmlFor="code">Kode Bahan</Label>
              <Input
                id="code"
                name="code"
                value={form.code}
                readOnly
                className="bg-muted text-muted-foreground"
              />
              <p className="text-xs text-muted-foreground">
                Kode tidak dapat diubah setelah bahan dibuat.
              </p>
            </div>
          ) : (
            <div className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
              Kode bahan akan dibuat otomatis oleh sistem.
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="name">Nama Bahan</Label>
            <Input
              id="name"
              name="name"
              placeholder="Contoh: Susu UHT"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Kategori</Label>
            <Input
              id="category"
              name="category"
              placeholder="Contoh: Dairy"
              value={form.category}
              onChange={handleChange}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="unit">Satuan Dasar</Label>
            <select
              id="unit"
              name="unit"
              value={form.unit}
              onChange={handleChange}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="gram">Gram (gr)</option>
              <option value="kg">Kilogram (kg)</option>
              <option value="ml">Mililiter (ml)</option>
              <option value="liter">Liter (l)</option>
              <option value="butir">Butir</option>
              <option value="buah">Buah</option>
              <option value="pcs">Pcs</option>
              <option value="siung">Siung</option>
              <option value="lembar">Lembar</option>
              <option value="batang">Batang</option>
              <option value="ikat">Ikat</option>
              <option value="bungkus">Bungkus</option>
              <option value="potong">Potong</option>
              <option value="kotak">Kotak</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="unitPrice">Harga Beli per Satuan (Rp)</Label>
            <Input
              id="unitPrice"
              name="unitPrice"
              type="number"
              min="0"
              step="any"
              placeholder="Contoh: 150"
              value={form.unitPrice}
              onChange={handleChange}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="stock">Stok Awal</Label>
              <Input
                id="stock"
                name="stock"
                type="number"
                min="0"
                step="any"
                value={form.stock}
                onChange={handleChange}
                required
                disabled={Boolean(ingredient)}
                aria-describedby={ingredient ? 'stock-hint' : undefined}
              />
              {ingredient && (
                <p id="stock-hint" className="text-xs text-muted-foreground">
                  Stok diubah lewat Penyesuaian Stok.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="minimumStock">Ambang Minimum</Label>
              <Input
                id="minimumStock"
                name="minimumStock"
                type="number"
                min="0"
                step="any"
                value={form.minimumStock}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit">
              {ingredient ? 'Simpan Perubahan' : 'Tambah Bahan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
