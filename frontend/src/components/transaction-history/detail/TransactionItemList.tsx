import { Package } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';
import type { TransactionDetailData } from '@/types/transaction';

import { ITEM_GRID, TYPE_CONFIG } from '../transactionConfig';
import { formatQuantity, formatRupiah, getTotal } from '../formatters';

function SectionTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3
      className={cn(
        'font-heading text-2xl font-semibold text-foreground',
        className
      )}
    >
      {children}
    </h3>
  );
}

export function TransactionItemList({
  transaction,
}: {
  transaction: TransactionDetailData;
}) {
  const { items } = transaction;
  const type = TYPE_CONFIG[transaction.type];

  return (
    <section className="flex flex-col gap-4 min-w-0">
      <SectionTitle className="hidden lg:block">
        Detail Item
      </SectionTitle>

      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="bg-secondary px-4 py-3 font-heading text-lg font-medium lg:hidden">
          Detail Item
        </div>

        <div
          className={cn(
            ITEM_GRID,
            'hidden min-w-[32rem] bg-secondary px-4 py-3 text-sm font-medium lg:grid'
          )}
        >
          <span>Item</span>
          <span className="text-center">Jumlah</span>
          <span className="text-right">Harga Satuan</span>
          <span className="text-right">Subtotal</span>
        </div>

        {items.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">
            Transaksi ini tidak memiliki rincian item.
          </p>
        ) : (
          <ul className="divide-y">
            {items.map((item) => (
              <li
                key={item.id}
                className={cn(
                  ITEM_GRID,
                  'min-w-[32rem] px-4 py-3 text-xs tabular-nums lg:py-4 lg:text-sm'
                )}
              >
                <div className="flex min-w-0 items-center gap-2 lg:gap-3">
                  <span
                    aria-hidden
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground lg:size-10"
                  >
                    <Package className="size-3.5 lg:size-5" />
                  </span>

                  <span className="min-w-0 flex-1 break-words font-medium">
                    {item.itemName}

                    {item.note ? (
                      <span className="block text-xs font-normal text-muted-foreground">
                        {item.note}
                      </span>
                    ) : null}
                  </span>
                </div>

                <span className="text-center">
                  {formatQuantity(item.quantity)} {item.unit}
                </span>

                <span className="text-right">
                  {formatRupiah(item.unitPrice)}
                </span>

                <span className="text-right">
                  {formatRupiah(item.quantity * item.unitPrice)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-between gap-4 border-t bg-secondary px-4 py-4">
          <span className="font-heading text-lg font-semibold lg:text-xl">
            Total
          </span>

          <span
            className={cn(
              'font-heading text-lg font-semibold tabular-nums lg:text-xl',
              type.amount
            )}
          >
            {formatRupiah(getTotal(transaction))}
          </span>
        </div>
      </div>
    </section>
  );
}
