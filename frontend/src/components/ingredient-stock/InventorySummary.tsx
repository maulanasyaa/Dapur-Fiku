import { Package, AlertTriangle, Target, Clock } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Ingredient, StockMovement } from '@/types/ingredient-stock';
import type { Product } from '@/types/hpp-menu';

import { formatRupiah } from '@/lib/hpp-calculation';
import { getIngredientStatus } from '@/lib/ingredient-status';

interface InventorySummaryProps {
  ingredients: Ingredient[];
  movements: StockMovement[];
  products: Product[];
  productsFailed?: boolean;
}

/**
 * Estimasi ketahanan stok (hari) dari riwayat pemakaian keluar.
 * Hanya dihitung bila semua pergerakan keluar memakai satuan yang sama —
 * menjumlah kg + liter + butir tidak menghasilkan angka yang bermakna.
 */
function estimateDaysRemaining(
  ingredients: Ingredient[],
  movements: StockMovement[]
): { days: number | null; mixedUnits: boolean } {
  const outMovements = movements.filter((m) => m.type === 'out');
  if (outMovements.length === 0) return { days: null, mixedUnits: false };

  const unitOf = (movement: StockMovement) =>
    movement.ingredient?.unit ??
    ingredients.find((item) => item.id === movement.ingredientId)?.unit ??
    '';

  const units = new Set(outMovements.map(unitOf).filter(Boolean));
  if (units.size !== 1) return { days: null, mixedUnits: true };

  const [unit] = [...units];
  const totalStock = ingredients
    .filter((item) => item.unit === unit)
    .reduce((sum, item) => sum + item.stock, 0);
  const totalOut = outMovements.reduce((sum, m) => sum + m.quantity, 0);
  if (totalStock <= 0 || totalOut <= 0) return { days: null, mixedUnits: false };

  const days = Math.max(
    1,
    new Set(outMovements.map((m) => m.date.slice(0, 10))).size
  );
  return { days: totalStock / (totalOut / days), mixedUnits: false };
}

/** Persentase bahan baku yang terpakai di minimal satu resep. */
function calculateIngredientUsage(
  ingredients: Ingredient[],
  products: Product[]
): number | null {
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

export default function InventorySummary({
  ingredients,
  movements,
  products,
  productsFailed = false,
}: InventorySummaryProps) {
  const totalValue = ingredients.reduce(
    (total, item) => total + item.stock * item.unitPrice,
    0
  );

  const criticalItems = ingredients.filter(
    (item) => getIngredientStatus(item) === 'critical'
  ).length;

  const { days: daysLeft, mixedUnits } = estimateDaysRemaining(
    ingredients,
    movements
  );
  const usagePct = productsFailed
    ? null
    : calculateIngredientUsage(ingredients, products);

  const summaries = [
    {
      title: 'Nilai Persediaan',
      value: formatRupiah(totalValue),
      description: 'Total nilai seluruh stok bahan baku',
      icon: Package,
    },
    {
      title: 'Stok Kritis',
      value: `${criticalItems} Bahan`,
      description: 'Bahan pada atau di bawah ambang minimum',
      icon: AlertTriangle,
    },
    {
      title: 'Bahan Terpakai di Menu',
      value: usagePct == null ? '—' : `${usagePct}%`,
      description: productsFailed
        ? 'Data menu gagal dimuat'
        : usagePct == null
          ? 'Belum ada resep untuk dihitung'
          : 'Persentase bahan yang dipakai di resep menu',
      icon: Target,
    },
    {
      title: 'Estimasi Ketahanan Stok',
      value: daysLeft == null ? '—' : `${daysLeft.toFixed(1)} Hari`,
      description:
        daysLeft == null
          ? mixedUnits
            ? 'Satuan pemakaian berbeda, estimasi tidak dihitung'
            : 'Belum ada data pemakaian stok'
          : 'Perkiraan ketahanan berdasarkan pemakaian keluar',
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

            <item.icon className="size-4 text-muted-foreground" aria-hidden />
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
