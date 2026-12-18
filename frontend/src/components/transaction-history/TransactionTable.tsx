import { parseISO } from 'date-fns';
import { Pencil, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { Transaction, TransactionCallbacks } from '@/types/transaction';

import { formatListDate, formatListTime, formatRupiah } from './formatters';
import { STATUS_CONFIG, TYPE_CONFIG } from './transactionConfig';
import { EMPTY_MESSAGE } from './TransactionCardList';

const TABLE_HEAD = 'font-medium text-foreground';

export function TransactionTable({
  transactions,
  onSelect,
  onEdit,
  onDelete,
}: Pick<TransactionCallbacks, 'onSelect' | 'onEdit' | 'onDelete'> & {
  transactions: Transaction[];
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={cn(TABLE_HEAD, 'h-14 pl-6')}>Tanggal</TableHead>
          <TableHead className={TABLE_HEAD}>Jenis Transaksi</TableHead>
          <TableHead className={TABLE_HEAD}>Deskripsi</TableHead>
          <TableHead className={cn(TABLE_HEAD, 'text-center')}>Jumlah</TableHead>
          <TableHead className={cn(TABLE_HEAD, 'text-center')}>Status Pembayaran</TableHead>
          <TableHead className={cn(TABLE_HEAD, 'pr-6 text-center')}>Aksi</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {transactions.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell
              colSpan={6}
              className="h-32 text-center text-muted-foreground"
            >
              {EMPTY_MESSAGE}
            </TableCell>
          </TableRow>
        ) : (
          transactions.map((trx) => {
            const date = parseISO(trx.date);
            const type = TYPE_CONFIG[trx.type];
            const status = trx.status && STATUS_CONFIG[trx.status];
            const TypeIcon = type.icon;

            return (
              <TableRow
                key={trx.id}
                className="h-[63px] cursor-pointer focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none"
                tabIndex={0}
                onClick={() => onSelect?.(trx)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect?.(trx);
                  }
                }}
              >
                <TableCell className="pl-6">
                  <div className="leading-tight font-medium">
                    {formatListDate(date)}
                  </div>
                  <div className="text-sm leading-tight text-muted-foreground">
                    {formatListTime(new Date(trx.createdAt))}
                  </div>
                </TableCell>
                <TableCell>
                  <span
                    className={cn(
                      'inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium',
                      type.badge
                    )}
                  >
                    <TypeIcon className="size-4" aria-hidden />
                    {type.label}
                  </span>
                </TableCell>
                <TableCell className="max-w-[220px] truncate" title={trx.description}>
                  {trx.description}
                </TableCell>
                <TableCell
                  className={cn(
                    'text-center font-medium tabular-nums',
                    type.amount
                  )}
                >
                  {type.sign} {formatRupiah(trx.amount)}
                </TableCell>
                <TableCell className="text-center">
                  {status ? (
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-4 py-1.5 text-sm font-medium',
                        status.badge
                      )}
                    >
                      {status.label}
                    </span>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell className="pr-6">
                  <div className="flex items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-10 rounded-lg bg-secondary/60"
                      aria-label={`Ubah transaksi ${trx.description}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onEdit?.(trx);
                      }}
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-10 rounded-lg bg-secondary/60"
                      aria-label={`Hapus transaksi ${trx.description}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onDelete?.(trx);
                      }}
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
