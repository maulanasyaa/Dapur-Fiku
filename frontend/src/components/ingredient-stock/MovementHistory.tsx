import { ArrowDownToLine, ArrowUpFromLine, SlidersHorizontal } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { StockMovement } from '@/types/ingredient-stock';

interface MovementHistoryProps {
  movements: StockMovement[];
  isLoading?: boolean;
  limit?: number;
}

const TYPE_LABEL: Record<StockMovement['type'], string> = {
  in: 'Masuk',
  out: 'Keluar',
  adjustment: 'Penyesuaian',
};

const TYPE_STYLE: Record<StockMovement['type'], string> = {
  in: 'border-success/30 bg-success/10 text-success',
  out: 'border-expense/30 bg-expense/10 text-expense',
  adjustment: 'border-warning/30 bg-warning/10 text-warning',
};

const TYPE_ICON = {
  in: ArrowDownToLine,
  out: ArrowUpFromLine,
  adjustment: SlidersHorizontal,
} as const;

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

export default function MovementHistory({
  movements,
  isLoading = false,
  limit = 10,
}: MovementHistoryProps) {
  const visibleMovements = movements.slice(0, limit);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Riwayat Pergerakan Stok</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2 py-2">
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
          </div>
        ) : visibleMovements.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Belum ada riwayat pergerakan stok.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b text-muted-foreground">
                <tr>
                  <th className="px-3 py-3">Tanggal</th>
                  <th className="px-3 py-3">Bahan Baku</th>
                  <th className="px-3 py-3">Jenis</th>
                  <th className="px-3 py-3">Jumlah</th>
                  <th className="px-3 py-3">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {visibleMovements.map((movement) => {
                  const Icon = TYPE_ICON[movement.type];
                  return (
                    <tr key={movement.id}>
                      <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                        {formatDate(movement.date)}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium">{movement.ingredient?.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {movement.ingredient?.code}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${TYPE_STYLE[movement.type]}`}
                        >
                          <Icon className="size-3.5" aria-hidden />
                          {TYPE_LABEL[movement.type]}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-medium">
                        {movement.quantity.toLocaleString('id-ID')}{' '}
                        {movement.ingredient?.unit}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {movement.note || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {movements.length > visibleMovements.length && (
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Menampilkan {visibleMovements.length} pergerakan terbaru dari{' '}
                {movements.length}. Lihat data lengkap lewat Download Laporan.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
