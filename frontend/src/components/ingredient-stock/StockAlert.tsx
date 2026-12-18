import { AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Ingredient } from '@/types/ingredient-stock';
import { getIngredientStatus } from '@/lib/ingredient-status';
import stockAlertEmptyImage from '@/assets/images/stock-alert-empty.png';

interface StockAlertProps {
  ingredients: Ingredient[];
}

function IngredientChips({ items }: { items: Ingredient[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li
          key={item.id}
          className="rounded-full border bg-background/70 px-2.5 py-1 text-xs text-foreground"
        >
          {item.name}
          <span className="text-muted-foreground">
            {' '}
            · {item.stock.toLocaleString('id-ID', { maximumFractionDigits: 2 })}{' '}
            {item.unit}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function StockAlert({ ingredients }: StockAlertProps) {
  const criticalItems = ingredients.filter(
    (item) => getIngredientStatus(item) === 'critical'
  );
  const lowItems = ingredients.filter(
    (item) => getIngredientStatus(item) === 'low'
  );
  const safeItems = ingredients.filter(
    (item) => getIngredientStatus(item) === 'safe'
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Peringatan Stok Bahan Baku</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {criticalItems.length > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-expense/30 bg-expense/10 p-3">
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0 text-expense"
              aria-hidden
            />
            <div className="min-w-0">
              <p className="font-medium text-expense">
                {criticalItems.length} bahan stok kritis
              </p>
              <p className="text-sm text-expense/90">
                Stok sudah di bawah atau sama dengan ambang minimum.
              </p>
              <IngredientChips items={criticalItems} />
            </div>
          </div>
        )}

        {lowItems.length > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3">
            <AlertCircle
              className="mt-0.5 size-5 shrink-0 text-warning"
              aria-hidden
            />
            <div className="min-w-0">
              <p className="font-medium text-warning">
                {lowItems.length} bahan mulai menipis
              </p>
              <p className="text-sm text-warning/90">
                Stok kurang dari 1,5× ambang minimum.
              </p>
              <IngredientChips items={lowItems} />
            </div>
          </div>
        )}

        {safeItems.length > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-success/30 bg-success/10 p-3">
            <CheckCircle2
              className="mt-0.5 size-5 shrink-0 text-success"
              aria-hidden
            />
            <div className="min-w-0">
              <p className="font-medium text-success">
                {safeItems.length} bahan stok aman
              </p>
              <p className="text-sm text-success/90">
                Persediaan bahan masih mencukupi.
              </p>
            </div>
          </div>
        )}

        {criticalItems.length === 0 && lowItems.length === 0 && (
          <div className="flex items-center gap-4 rounded-lg border border-dashed bg-muted/40 p-4 sm:p-5">
            <img
              src={stockAlertEmptyImage}
              alt=""
              aria-hidden
              className="h-20 w-20 object-contain sm:h-24 sm:w-24"
            />
            <div className="min-w-0">
              {ingredients.length === 0 ? (
                <>
                  <p className="font-medium text-foreground">
                    Belum ada bahan baku
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Tambahkan bahan baku untuk mulai memantau stok. Peringatan
                    akan muncul di sini saat ada stok kritis atau mulai
                    menipis.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-medium text-foreground">
                    Tidak ada peringatan saat ini
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Semua bahan baku stoknya aman. Peringatan akan muncul di
                    sini saat ada stok kritis atau mulai menipis.
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
