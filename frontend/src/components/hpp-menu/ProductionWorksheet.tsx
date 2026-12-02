// Lembar kerja produksi berdasarkan produk yang dipilih.

import { useEffect, useState } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import {
  calculateFoodCostPercentage,
  calculateHpp,
  calculateMargin,
  calculateTotalCost,
  formatRupiah,
  resolveIngredients,
} from '@/lib/hpp-calculation';
import { cn } from '@/lib/utils';

import type { ProductionWorksheetProps } from '@/types/hpp-menu';

export default function ProductionWorksheet({
  product,
  recipe,
  onPriceChange,
  onDelete,
}: ProductionWorksheetProps & {
  onPriceChange?: (price: number) => void;
  onDelete?: () => void;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  // Draft string lokal untuk harga jual — mencegah bug "0 di depan":
  // input tidak dipaksa jadi angka tiap ketikan, sehingga bisa dikosongkan.
  const [priceDraft, setPriceDraft] = useState(() =>
    Number.isFinite(product.price) ? String(product.price) : ''
  );

  // Sinkronkan draft saat produk terpilih berubah, bukan saat harga berubah
  // (agar input tidak ter-reset di tengah mengetik).
  useEffect(() => {
    setPriceDraft(Number.isFinite(product.price) ? String(product.price) : '');
  }, [product.id]);

  const resolvedIngredients = resolveIngredients(recipe);

  const ingredientTotal = resolvedIngredients.reduce(
    (total, ingredient) => total + ingredient.quantity * ingredient.unitPrice,
    0
  );

  const additionalCostTotal = recipe.additionalCosts.reduce(
    (total, cost) => total + cost.amount,
    0
  );

  const productionTotal = calculateTotalCost(recipe);
  const hppPerUnit = calculateHpp(recipe);

  const priceValue = Number(priceDraft);
  const hasPrice = priceDraft.trim() !== '' && Number.isFinite(priceValue);

  function handlePriceChange(value: string) {
    setPriceDraft(value);
    if (value.trim() === '') {
      onPriceChange?.(NaN);
      return;
    }
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      onPriceChange?.(parsed);
    }
  }

  const foodCostPct = calculateFoodCostPercentage(
    hppPerUnit,
    hasPrice ? priceValue : NaN
  );
  const margin = calculateMargin(hppPerUnit, hasPrice ? priceValue : NaN);
  const marginPct = foodCostPct == null ? null : 100 - foodCostPct;

  // tone untuk food cost %: baik ≤30, sedang ≤40, tinggi >40
  const foodCostTone =
    foodCostPct == null
      ? ''
      : foodCostPct <= 30
        ? 'bg-success/15 text-success'
        : foodCostPct <= 40
          ? 'bg-warning/20 text-warning'
          : 'bg-expense/12 text-expense';

  return (
    <section className="space-y-4">
      <h2 className="font-heading text-2xl font-semibold">
        Lembar Kerja Produksi
      </h2>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>{product.name}</CardTitle>
            <p className="text-sm text-muted-foreground">{product.category}</p>
          </div>
          {onDelete && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Hapus menu ${product.name}`}
              onClick={() => setDeleteOpen(true)}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-2 text-sm font-medium">Hasil Produksi</p>
              <div className="rounded-lg bg-muted p-3">
                <p className="text-lg font-semibold">
                  {recipe.yieldQuantity} {recipe.yieldUnit}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="selling-price">
                Harga Jual per {recipe.yieldUnit}
              </Label>
              <Input
                id="selling-price"
                type="number"
                inputMode="numeric"
                min={0}
                step="any"
                placeholder="Masukkan harga jual"
                value={priceDraft}
                onChange={(event) => handlePriceChange(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Dipakai untuk menghitung margin &amp; food cost %.
              </p>
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-semibold">Komposisi Bahan Baku</h3>

            <div className="space-y-3">
              {resolvedIngredients.map((ingredient) => {
                const subtotal = ingredient.quantity * ingredient.unitPrice;

                return (
                  <div
                    key={ingredient.name}
                    className="flex items-center justify-between gap-3 border-b pb-3"
                  >
                    <div>
                      <p className="font-medium">{ingredient.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {ingredient.quantity} {ingredient.unit}
                        {' × '}
                        {formatRupiah(ingredient.unitPrice)}
                      </p>
                    </div>

                    <p className="text-sm font-medium">
                      {formatRupiah(subtotal)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex justify-between font-semibold">
              <span>Total Bahan Baku</span>
              <span>{formatRupiah(ingredientTotal)}</span>
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-semibold">Biaya Produksi Tambahan</h3>

            <div className="space-y-3">
              {recipe.additionalCosts.map((cost) => (
                <div
                  key={cost.name}
                  className="flex justify-between gap-3 text-sm"
                >
                  <span className="text-muted-foreground">{cost.name}</span>
                  <span className="font-medium">
                    {formatRupiah(cost.amount)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-between font-semibold">
              <span>Total Biaya Tambahan</span>
              <span>{formatRupiah(additionalCostTotal)}</span>
            </div>
          </div>

          <div className="space-y-3 rounded-lg bg-muted p-4">
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                Total Biaya Produksi
              </span>
              <span className="font-semibold">
                {formatRupiah(productionTotal)}
              </span>
            </div>

            <div className="flex justify-between gap-3 border-t pt-3">
              <div>
                <p className="font-semibold">HPP per Unit</p>
                <p className="text-xs text-muted-foreground">
                  {formatRupiah(productionTotal)} ÷ {recipe.yieldQuantity}
                </p>
              </div>

              <p className="text-xl font-bold text-primary">
                {formatRupiah(hppPerUnit)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t pt-3">
              <div className="rounded-lg bg-card p-3">
                <p className="text-xs text-muted-foreground">Food Cost %</p>
                <p
                  className={cn(
                    'mt-1 inline-flex rounded-full px-2.5 py-0.5 text-sm font-semibold',
                    foodCostTone
                  )}
                >
                  {foodCostPct == null
                    ? '—'
                    : `${foodCostPct.toFixed(1)}%`}
                </p>
              </div>

              <div className="rounded-lg bg-card p-3">
                <p className="text-xs text-muted-foreground">
                  Margin per Unit
                </p>
                <p className="mt-1 text-base font-semibold">
                  {margin == null ? '—' : formatRupiah(margin)}{' '}
                  {marginPct != null && (
                    <span className="text-xs font-medium text-muted-foreground">
                      ({marginPct.toFixed(0)}%)
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus menu ini?</AlertDialogTitle>
            <AlertDialogDescription>
              "{product.name}" beserta resepnya akan dihapus permanen. Tindakan
              ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setDeleteOpen(false);
                onDelete?.();
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
