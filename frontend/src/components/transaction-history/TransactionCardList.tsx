import { parseISO } from 'date-fns';
import { ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { Transaction, TransactionCallbacks } from '@/types/transaction';

import { formatListDate, formatListTime, formatRupiah } from './formatters';
import { TYPE_CONFIG } from './transactionConfig';

export const EMPTY_MESSAGE = 'Tidak ada transaksi yang sesuai.';

export function TransactionCardList({
  transactions,
  onSelect,
  className,
}: Pick<TransactionCallbacks, 'onSelect'> & {
  transactions: Transaction[];
  className?: string;
}) {
  if (transactions.length === 0) {
    return (
      <p
        className={cn(
          'rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground',
          className
        )}
      >
        {EMPTY_MESSAGE}
      </p>
    );
  }

  return (
    <ul className={cn('flex flex-col gap-3', className)}>
      {transactions.map((trx) => {
        const date = parseISO(trx.date);
        const { label, icon: Icon, badge, amount, sign } = TYPE_CONFIG[trx.type];

        return (
          <li key={trx.id}>
            <button
              type="button"
              onClick={() => onSelect?.(trx)}
              className="flex w-full items-center gap-4 rounded-2xl border bg-card p-4 text-left shadow-xs transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span
                aria-hidden
                className={cn(
                  'flex size-12 shrink-0 items-center justify-center rounded-full',
                  badge
                )}
              >
                <Icon className="size-6" />
              </span>

              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    'inline-flex rounded-full px-3 py-1 text-sm font-medium',
                    badge
                  )}
                >
                  {label}
                </span>
                <span className="mt-2 block text-sm text-muted-foreground">
                  {formatListDate(date)} •{' '}
                  {formatListTime(new Date(trx.createdAt))}
                </span>
                <span
                  className="block truncate text-sm text-muted-foreground"
                  title={trx.description}
                >
                  {trx.description}
                </span>
              </span>

              <span className="flex flex-col items-end gap-4 self-stretch">
                <span
                  className={cn(
                    'text-base font-semibold whitespace-nowrap tabular-nums',
                    amount
                  )}
                >
                  {sign} {formatRupiah(trx.amount)}
                </span>
                <ChevronRight
                  aria-hidden
                  className="size-5 text-muted-foreground"
                />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
