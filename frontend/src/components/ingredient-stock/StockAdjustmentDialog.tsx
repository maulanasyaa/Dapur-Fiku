import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Ingredient, StockMovement } from '@/types/ingredient-stock';

interface StockAdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ingredients: Ingredient[];
  onSave: (movement: Omit<StockMovement, 'id' | 'date'>) => void | Promise<void>;
}

type MovementType = StockMovement['type'];

const TYPE_LABEL: Record<MovementType, string> = {
  in: 'Stok Masuk',
  out: 'Stok Keluar',
  adjustment: 'Penyesuaian Stok',
};

const formatAmount = (value: number) =>
  value.toLocaleString('id-ID', { maximumFractionDigits: 2 });

function StockAdjustmentForm({
  ingredients,
  onSave,
  onClose,
}: {
  ingredients: Ingredient[];
  onSave: (movement: Omit<StockMovement, 'id' | 'date'>) => void | Promise<void>;
  onClose: () => void;
}) {
  const [ingredientId, setIngredientId] = useState('');
  const [type, setType] = useState<MovementType>('in');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selected = ingredients.find((item) => item.id === ingredientId);
  const isEmpty = ingredients.length === 0;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setError('');
    setFieldError('');

    const amount = Number(quantity);

    if (!ingredientId || !selected) {
      setFieldError('Pilih bahan baku dulu.');
      document.getElementById('ingredient')?.focus();
      return;
    }

    if (quantity.trim() === '' || !Number.isFinite(amount)) {
      setFieldError('Jumlah wajib diisi.');
      document.getElementById('quantity')?.focus();
      return;
    }

    if (type === 'adjustment') {
      if (amount < 0) {
        setFieldError('Stok aktual tidak boleh negatif.');
        document.getElementById('quantity')?.focus();
        return;
      }
    } else if (amount <= 0) {
      setFieldError('Jumlah harus lebih dari 0.');
      document.getElementById('quantity')?.focus();
      return;
    }

    if (type === 'out' && amount > selected.stock) {
      setFieldError(
        `Jumlah keluar melebihi stok saat ini (${formatAmount(selected.stock)} ${selected.unit}).`
      );
      document.getElementById('quantity')?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        ingredientId,
        type,
        quantity: amount,
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan stok.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const quantityLabel =
    type === 'adjustment'
      ? 'Stok Aktual'
      : type === 'out'
        ? 'Jumlah Keluar'
        : 'Jumlah Masuk';

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
        {isEmpty && (
          <p className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
            Belum ada bahan baku. Tambahkan bahan baku dulu sebelum mencatat
            pergerakan stok.
          </p>
        )}

        <div className="space-y-2">
          <Label htmlFor="ingredient">Bahan Baku</Label>
          <select
            id="ingredient"
            value={ingredientId}
            onChange={(event) => {
              setIngredientId(event.target.value);
              setFieldError('');
            }}
            disabled={isEmpty}
            aria-invalid={Boolean(fieldError) && !ingredientId}
            className="h-11 w-full rounded-md border bg-background px-3 text-sm sm:h-10"
          >
            <option value="">Pilih bahan baku</option>
            {ingredients.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({formatAmount(item.stock)} {item.unit})
              </option>
            ))}
          </select>
          {selected && (
            <p className="text-xs text-muted-foreground">
              Stok saat ini: {formatAmount(selected.stock)} {selected.unit}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="movement-type">Jenis Pergerakan</Label>
          <select
            id="movement-type"
            value={type}
            onChange={(event) => {
              setType(event.target.value as MovementType);
              setFieldError('');
            }}
            disabled={isEmpty}
            className="h-11 w-full rounded-md border bg-background px-3 text-sm sm:h-10"
          >
            <option value="in">Stok Masuk</option>
            <option value="out">Stok Keluar</option>
            <option value="adjustment">Penyesuaian Stok</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="quantity">{quantityLabel}</Label>
          <Input
            id="quantity"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="Masukkan jumlah"
            value={quantity}
            onChange={(event) => {
              setQuantity(event.target.value);
              setFieldError('');
            }}
            disabled={isEmpty}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={fieldError ? 'quantity-error' : 'quantity-hint'}
            className="h-11 sm:h-10"
          />
          {fieldError && (
            <p id="quantity-error" role="alert" className="text-xs text-destructive">
              {fieldError}
            </p>
          )}
          <p id="quantity-hint" className="text-xs text-muted-foreground">
            {type === 'adjustment'
              ? 'Masukkan jumlah stok akhir berdasarkan pengecekan fisik.'
              : type === 'out'
                ? 'Jumlah yang dipakai atau keluar dari gudang.'
                : 'Jumlah yang masuk ke gudang.'}
            {selected ? ` Satuan: ${selected.unit}.` : ''}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="note">Catatan (Opsional)</Label>
          <textarea
            id="note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Contoh: Pembelian bahan dari supplier"
            rows={3}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="border-t border-border bg-muted/30 px-5 py-4 sm:px-6">
        {error && (
          <p
            role="alert"
            className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:h-9 sm:w-auto"
            disabled={submitting}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="submit"
            className="h-11 w-full sm:h-9 sm:w-auto"
            disabled={submitting || isEmpty}
          >
            {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
          </Button>
        </div>
      </div>
    </form>
  );
}

export default function StockAdjustmentDialog({
  open,
  onOpenChange,
  ingredients,
  onSave,
}: StockAdjustmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border px-5 py-5 pr-14 text-left sm:px-6 sm:pr-14">
          <DialogTitle>Penyesuaian Stok</DialogTitle>
          <DialogDescription>
            Catat {TYPE_LABEL.in.toLowerCase()}, {TYPE_LABEL.out.toLowerCase()},
            atau penyesuaian stok bahan baku.
          </DialogDescription>
        </DialogHeader>

        <StockAdjustmentForm
          key={open ? 'open' : 'closed'}
          ingredients={ingredients}
          onSave={onSave}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
