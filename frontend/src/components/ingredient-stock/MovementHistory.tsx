import { format } from 'date-fns';
import { ArrowDownToLine, ArrowUpFromLine, SlidersHorizontal } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppPreferences } from '@/providers/app-preferences';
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

function TypeBadge({ type }: { type: StockMovement['type'] }) {
  const Icon = TYPE_ICON[type];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${TYPE_STYLE[type]}`}
    >
      <Icon className="size-3.5" aria-hidden />
      {TYPE_LABEL[type]}
    </span>
  );
}

const formatQuantity = (value: number) =>
  value.toLocaleString('id-ID', { maximumFractionDigits: 2 });

export default function MovementHistory({
  movements,
  isLoading = false,
  limit = 10,
}: MovementHistoryProps) {
  const { formatDate } = useAppPreferences();
  const visibleMovements = movements.slice(0, limit);

  const formatDateTime = (value: string) => {
    const date = new Date(value);
    return `${formatDate(date)} · ${format(date, 'HH.mm')}`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Riwayat Pergerakan Stok</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2 py-2">
            <div className="h-4 w-full motion-safe:animate-pulse rounded bg-muted" />
            <div className="h-4 w-full motion-safe:animate-pulse rounded bg-muted" />
            <div className="h-4 w-2/3 motion-safe:animate-pulse rounded bg-muted" />
          </div>
        ) : visibleMovements.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Belum ada riwayat pergerakan stok.
          </p>
        ) : (
          <>
            {/* Mobile: daftar bertumpuk. */}
            <ul className="divide-y md:hidden">
              {visibleMovements.map((movement) => (
                <li key={movement.id} className="space-y-2 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium break-words">
                        {movement.ingredient?.name ?? 'Bahan tidak ditemukan'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {movement.ingredient?.code}
                      </p>
                    </div>
                    <TypeBadge type={movement.type} />
                  </div>

                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">
                      {formatQuantity(movement.quantity)}{' '}
                      {movement.ingredient?.unit}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(movement.date)}
                    </span>
                  </div>

                  {movement.note && (
                    <p className="text-sm text-muted-foreground break-words">
                      {movement.note}
                    </p>
                  )}
                </li>
              ))}
            </ul>

            {/* Desktop: tabel. */}
            <table className="hidden w-full text-left text-sm md:table">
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
                {visibleMovements.map((movement) => (
                  <tr key={movement.id}>
                    <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                      {formatDateTime(movement.date)}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium">
                        {movement.ingredient?.name ?? 'Bahan tidak ditemukan'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {movement.ingredient?.code}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <TypeBadge type={movement.type} />
                    </td>
                    <td className="px-3 py-3 font-medium">
                      {formatQuantity(movement.quantity)}{' '}
                      {movement.ingredient?.unit}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">
                      {movement.note || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {movements.length > visibleMovements.length && (
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Menampilkan {visibleMovements.length} pergerakan terbaru dari{' '}
                {movements.length}. Lihat data lengkap lewat Download Laporan.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
