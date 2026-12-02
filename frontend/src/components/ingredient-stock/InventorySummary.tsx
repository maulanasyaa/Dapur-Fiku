import { Package, AlertTriangle, Target, Clock } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Ingredient } from '@/types/ingredient-stock';

import { formatRupiah } from '@/lib/hpp-calculation';

interface InventorySummaryProps {
  ingredients: Ingredient[];
}

export default function InventorySummary({
  ingredients,
}: InventorySummaryProps) {
  const totalValue = ingredients.reduce(
    (total, item) => total + item.stock * item.unitPrice,
    0
  );

  const criticalItems = ingredients.filter(
    (item) => item.stock <= item.minimumStock
  ).length;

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
      value: '98.4%',
      description: 'Akurasi penggunaan bahan resep',
      icon: Target,
    },
    {
      title: 'Estimasi Ketahanan Dapur',
      value: '3.5 Hari',
      description: 'Perkiraan ketahanan stok bahan',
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
