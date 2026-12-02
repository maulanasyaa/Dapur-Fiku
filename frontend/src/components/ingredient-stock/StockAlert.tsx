import { AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Ingredient } from '@/types/ingredient-stock';

interface StockAlertProps {
  ingredients: Ingredient[];
}

export default function StockAlert({ ingredients }: StockAlertProps) {
  const criticalItems = ingredients.filter(
    (item) => item.stock <= item.minimumStock
  );

  const lowItems = ingredients.filter(
    (item) =>
      item.stock > item.minimumStock && item.stock <= item.minimumStock * 1.5
  );

  const safeItems = ingredients.filter(
    (item) => item.stock > item.minimumStock * 1.5
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Peringatan Stok Bahan Baku</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {criticalItems.length > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-expense/30 bg-expense/10 p-3">
            <AlertTriangle className="mt-0.5 size-5 text-expense" />
            <div>
              <p className="font-medium text-expense">
                {criticalItems.length} bahan stok kritis
              </p>
              <p className="text-sm text-expense/90">
                {criticalItems.map((item) => item.name).join(', ')}
              </p>
            </div>
          </div>
        )}

        {lowItems.length > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3">
            <AlertCircle className="mt-0.5 size-5 text-warning" />
            <div>
              <p className="font-medium text-warning">
                {lowItems.length} bahan mulai menipis
              </p>
              <p className="text-sm text-warning/90">
                {lowItems.map((item) => item.name).join(', ')}
              </p>
            </div>
          </div>
        )}

        {safeItems.length > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-success/30 bg-success/10 p-3">
            <CheckCircle2 className="mt-0.5 size-5 text-success" />
            <div>
              <p className="font-medium text-success">
                {safeItems.length} bahan stok aman
              </p>
              <p className="text-sm text-success/90">
                Persediaan bahan masih mencukupi.
              </p>
            </div>
          </div>
        )}

        {ingredients.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Belum ada data bahan baku.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
