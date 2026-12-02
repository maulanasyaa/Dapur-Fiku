import { Package, AlertTriangle, Target, Clock } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Ingredient, StockMovement } from '@/types/ingredient-stock';
import type { Product } from '@/types/hpp-menu';

import { formatRupiah } from '@/lib/hpp-calculation';

interface InventorySummaryProps {
  ingredients: Ingredient[];
  movements: StockMovement[];
  products: Product[];
}

/** Hitung estimasi ketahanan stok (hari) dari riwayat pemakaian keluar. */
function estimateDaysRemaining(
  ingredients: Ingredient[],
  movements: StockMovement[]
): number | null {
  const outMovements = movements.filter((m) => m.type === 'out');
  if (outMovements.length === 0) return null;

  const totalStock = ingredients.reduce((sum, i) => sum + i.stock, 0);
  const totalOut = outMovements.reduce((sum, m) => sum + m.quantity, 0);
  if (totalStock <= 0 || totalOut <= 0) return null;

  const days = Math.max(
    1,
    new Set(outMovements.map((m) => m.date.slice(0, 10))).size
  );
  const avgDailyUse = totalOut / days;
  return totalStock / avgDailyUse;
}

/** Persentase bahan baku yang terpakai di minimal satu resep. */
function calculateIngredientUsage(ingredients: Ingredient[], products: Product[]): number | null {
  if (ingredients.length === 0) return null;

  const usedIds = new Set<string>();
  for (const product of products) {
    for (const line of product.recipe?.ingredients ?? []) {
      usedIds.add(line.ingredientId);
    }
  }

  const usedCount = ingredients.filter((i) => usedIds.has(i.id)).length;
  return Math.round((usedCount / ingredients.length) * 1000) / 10;
}

export default function InventorySummary({ ingredients, movements, products }: InventorySummaryProps) {
  const totalValue = ingredients.reduce(
    (total, item) => total + item.stock * item.unitPrice,
    0
  );

  const criticalItems = ingredients.filter(
    (item) => item.stock <= item.minimumStock
  ).length;

  const daysLeft = estimateDaysRemaining(ingredients, movements);
  const usagePct = calculateIngredientUsage(ingredients, products);

  const summaries = [
    {
      title: 'Valuasi Inventaris Kas',
      value: formatRupiah(totalValue),
      description: 'Total nilai seluruh stok bahan baku',
      icon: Package,
    },
    {
      title: 'Status Ambang Kritis',
      value: `${criticalItems} Bahan`,
      description: 'Bahan yang perlu segera diperiksa',
      icon: AlertTriangle,
    },
    {
      title: 'Presisi Potong Resep',
      value: usagePct == null ? '—' : `${usagePct}%`,
      description:
        usagePct == null
          ? 'Belum ada resep untuk dihitung'
          : 'Persentase bahan yang terpakai di menu',
      icon: Target,
    },
    {
      title: 'Estimasi Ketahanan Dapur',
      value: daysLeft == null ? '—' : `${daysLeft.toFixed(1)} Hari`,
      description:
        daysLeft == null
          ? 'Belum ada data pemakaian stok'
          : 'Perkiraan ketahanan stok bahan',
      icon: Clock,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {summaries.map((item) => (
        <Card key={item.title}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {item.title}
            </CardTitle>

            <item.icon className="size-4 text-muted-foreground" />
          </CardHeader>

          <CardContent>
            <p className="text-2xl font-semibold">{item.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {item.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
