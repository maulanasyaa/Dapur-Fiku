import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Ingredient, StockMovement } from '@/types/ingredient-stock';

interface StockAdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ingredients: Ingredient[];
  onSave: (movement: Omit<StockMovement, 'id' | 'date'>) => void | Promise<boolean>;
}

export default function StockAdjustmentDialog({
  open,
  onOpenChange,
  ingredients,
  onSave,
}: StockAdjustmentDialogProps) {
  const [ingredientId, setIngredientId] = useState('');
  const [type, setType] = useState<'in' | 'out' | 'adjustment'>('in');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(quantity);

    if (!ingredientId || !Number.isFinite(amount) || amount <= 0) {
      return;
    }

    setSubmitting(true);
    const ok = await onSave({
      ingredientId,
      type,
      quantity: amount,
      note: note.trim(),
    });
    setSubmitting(false);

    if (ok === false) return;

    setIngredientId('');
    setType('in');
    setQuantity('');
    setNote('');
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Penyesuaian Stok</DialogTitle>
          <DialogDescription>
            Catat stok masuk, stok keluar, atau penyesuaian stok bahan baku.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ingredient">Bahan Baku</Label>
            <select
              id="ingredient"
              value={ingredientId}
              onChange={(event) => setIngredientId(event.target.value)}
              required
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">Pilih bahan baku</option>
              {ingredients.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.stock} {item.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="movement-type">Jenis Pergerakan</Label>
            <select
              id="movement-type"
              value={type}
              onChange={(event) => setType(event.target.value as typeof type)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="in">Stok Masuk</option>
              <option value="out">Stok Keluar</option>
              <option value="adjustment">Penyesuaian Stok</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity">
              {type === 'adjustment' ? 'Stok Aktual' : 'Jumlah Stok'}
            </Label>
            <Input
              id="quantity"
              type="number"
              min="0.01"
              step="any"
              placeholder="Masukkan jumlah"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              required
            />
            {type === 'adjustment' && (
              <p className="text-xs text-muted-foreground">
                Masukkan jumlah stok akhir berdasarkan pengecekan fisik.
              </p>
            )}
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

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
