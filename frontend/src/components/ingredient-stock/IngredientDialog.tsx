import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useAppPreferences } from '@/providers/app-preferences';
import type { Ingredient, IngredientInput } from '@/types/ingredient-stock';

interface IngredientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: IngredientInput) => void | Promise<void>;
  ingredient?: Ingredient | null;
  categories?: string[];
}

const UNIT_OPTIONS = [
  { value: 'gram', label: 'Gram (gr)' },
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'ml', label: 'Mililiter (ml)' },
  { value: 'liter', label: 'Liter (l)' },
  { value: 'butir', label: 'Butir' },
  { value: 'buah', label: 'Buah' },
  { value: 'pcs', label: 'Pcs' },
  { value: 'siung', label: 'Siung' },
  { value: 'lembar', label: 'Lembar' },
  { value: 'batang', label: 'Batang' },
  { value: 'ikat', label: 'Ikat' },
  { value: 'bungkus', label: 'Bungkus' },
  { value: 'potong', label: 'Potong' },
  { value: 'kotak', label: 'Kotak' },
];

type FieldName =
  | 'name'
  | 'category'
  | 'unitPrice'
  | 'stock'
  | 'minimumStock';

type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: FieldName[] = [
  'name',
  'category',
  'unitPrice',
  'stock',
  'minimumStock',
];

const FIELD_ID: Record<FieldName, string> = {
  name: 'name',
  category: 'category',
  unitPrice: 'unitPrice',
  stock: 'stock',
  minimumStock: 'minimumStock',
};

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  );
}

/** Isi form dirender ulang tiap dialog dibuka sehingga draft selalu bersih. */
function IngredientForm({
  ingredient,
  categories,
  onSave,
  onClose,
}: {
  ingredient?: Ingredient | null;
  categories: string[];
  onSave: (data: IngredientInput) => void | Promise<void>;
  onClose: () => void;
}) {
  const { currency } = useAppPreferences();
  const isEdit = Boolean(ingredient);

  const [form, setForm] = useState({
    code: ingredient?.code ?? '',
    name: ingredient?.name ?? '',
    category: ingredient?.category ?? '',
    unit: ingredient?.unit ?? 'gram',
    unitPrice: ingredient ? String(ingredient.unitPrice) : '',
    stock: ingredient ? String(ingredient.stock) : '',
    minimumStock: ingredient ? String(ingredient.minimumStock) : '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    const unitPrice = Number(form.unitPrice);
    const stock = Number(form.stock);
    const minimumStock = Number(form.minimumStock);

    if (!form.name.trim()) next.name = 'Nama bahan wajib diisi.';
    if (!form.category.trim()) next.category = 'Kategori wajib diisi.';

    if (form.unitPrice.trim() === '') next.unitPrice = 'Harga beli wajib diisi.';
    else if (!Number.isFinite(unitPrice) || unitPrice < 0)
      next.unitPrice = 'Harga beli tidak boleh negatif.';

    if (!isEdit) {
      if (form.stock.trim() === '') next.stock = 'Stok awal wajib diisi.';
      else if (!Number.isFinite(stock) || stock < 0)
        next.stock = 'Stok awal tidak boleh negatif.';
    }

    if (form.minimumStock.trim() === '')
      next.minimumStock = 'Ambang minimum wajib diisi.';
    else if (!Number.isFinite(minimumStock) || minimumStock < 0)
      next.minimumStock = 'Ambang minimum tidak boleh negatif.';

    return next;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setSaveError('');
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const first = FIELD_ORDER.find((field) => nextErrors[field]);
      if (first) document.getElementById(FIELD_ID[first])?.focus();
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        // Saat tambah, kode dihilangkan agar backend membuat otomatis.
        // Saat edit, kode ikut dikirim (identitas tetap).
        ...(ingredient ? { code: form.code.trim() } : {}),
        name: form.name.trim(),
        category: form.category.trim(),
        unit: form.unit,
        unitPrice: Number(form.unitPrice),
        stock: Number(form.stock),
        minimumStock: Number(form.minimumStock),
      });
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : 'Gagal menyimpan bahan.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
        {ingredient ? (
          <div className="space-y-2">
            <Label htmlFor="code">Kode Bahan</Label>
            <Input
              id="code"
              name="code"
              value={form.code}
              readOnly
              className="h-11 bg-muted text-muted-foreground sm:h-10"
            />
            <p className="text-xs text-muted-foreground">
              Kode tidak dapat diubah setelah bahan dibuat.
            </p>
          </div>
        ) : (
          <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
            Kode bahan akan dibuat otomatis oleh sistem.
          </p>
        )}

        <div className="space-y-2">
          <Label htmlFor="name">Nama Bahan</Label>
          <Input
            id="name"
            name="name"
            placeholder="Contoh: Susu UHT"
            value={form.name}
            onChange={handleChange}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'name-error' : undefined}
            className="h-11 sm:h-10"
          />
          <FieldError id="name-error" message={errors.name} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category">Kategori</Label>
          <Input
            id="category"
            name="category"
            placeholder="Contoh: Dairy"
            list="ingredient-category-options"
            value={form.category}
            onChange={handleChange}
            aria-invalid={Boolean(errors.category)}
            aria-describedby={errors.category ? 'category-error' : undefined}
            className="h-11 sm:h-10"
          />
          <datalist id="ingredient-category-options">
            {categories.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <FieldError id="category-error" message={errors.category} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="unit">Satuan Dasar</Label>
          <select
            id="unit"
            name="unit"
            value={form.unit}
            onChange={handleChange}
            className="h-11 w-full rounded-md border bg-background px-3 text-sm sm:h-10"
          >
            {UNIT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="unitPrice">
            Harga Beli per Satuan ({currency})
          </Label>
          <Input
            id="unitPrice"
            name="unitPrice"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="Contoh: 15000"
            value={form.unitPrice}
            onChange={handleChange}
            aria-invalid={Boolean(errors.unitPrice)}
            aria-describedby={
              errors.unitPrice ? 'unitPrice-error' : undefined
            }
            className="h-11 sm:h-10"
          />
          <FieldError id="unitPrice-error" message={errors.unitPrice} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="stock">Stok Awal</Label>
            <Input
              id="stock"
              name="stock"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={form.stock}
              onChange={handleChange}
              disabled={isEdit}
              aria-invalid={Boolean(errors.stock)}
              aria-describedby={
                errors.stock
                  ? 'stock-error'
                  : isEdit
                    ? 'stock-hint'
                    : undefined
              }
              className="h-11 sm:h-10"
            />
            <FieldError id="stock-error" message={errors.stock} />
            {isEdit && (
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
              inputMode="decimal"
              min="0"
              step="any"
              value={form.minimumStock}
              onChange={handleChange}
              aria-invalid={Boolean(errors.minimumStock)}
              aria-describedby={
                errors.minimumStock ? 'minimumStock-error' : undefined
              }
              className="h-11 sm:h-10"
            />
            <FieldError
              id="minimumStock-error"
              message={errors.minimumStock}
            />
          </div>
        </div>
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
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="submit"
            className="h-11 w-full sm:h-9 sm:w-auto"
            disabled={isSaving}
          >
            {isSaving
              ? 'Menyimpan...'
              : isEdit
                ? 'Simpan Perubahan'
                : 'Tambah Bahan'}
          </Button>
        </div>
      </div>
    </form>
  );
}

export default function IngredientDialog({
  open,
  onOpenChange,
  onSave,
  ingredient,
  categories = [],
}: IngredientDialogProps) {
  const isEdit = Boolean(ingredient);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border px-5 py-5 pr-14 text-left sm:px-6 sm:pr-14">
          <DialogTitle>
            {isEdit ? 'Edit Bahan Baku' : 'Tambah Bahan Baku'}
          </DialogTitle>
          <DialogDescription>
            Lengkapi informasi bahan baku dan persediaannya.
          </DialogDescription>
        </DialogHeader>

        <IngredientForm
          key={ingredient?.id ?? 'new'}
          ingredient={ingredient}
          categories={categories}
          onSave={onSave}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
