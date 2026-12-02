import { AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Ingredient } from '@/types/bahanbaku-stok';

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
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3">
            <AlertTriangle className="mt-0.5 size-5 text-red-600" />
            <div>
              <p className="font-medium text-red-700">
                {criticalItems.length} bahan stok kritis
              </p>
              <p className="text-sm text-red-600">
                {criticalItems.map((item) => item.name).join(', ')}
              </p>
            </div>
          </div>
        )}

        {lowItems.length > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-yellow-200 bg-yellow-50 p-3">
            <AlertCircle className="mt-0.5 size-5 text-yellow-600" />
            <div>
              <p className="font-medium text-yellow-700">
                {lowItems.length} bahan mulai menipis
              </p>
              <p className="text-sm text-yellow-600">
                {lowItems.map((item) => item.name).join(', ')}
              </p>
            </div>
          </div>
        )}

        {safeItems.length > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-3">
            <CheckCircle2 className="mt-0.5 size-5 text-green-600" />
            <div>
              <p className="font-medium text-green-700">
                {safeItems.length} bahan stok aman
              </p>
              <p className="text-sm text-green-600">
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
