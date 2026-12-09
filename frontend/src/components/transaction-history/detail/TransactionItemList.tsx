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
    <section className="flex min-w-0 flex-col gap-4">
      <SectionTitle className="hidden lg:block">
        Detail Item
      </SectionTitle>

      <div className="w-full min-w-0 overflow-hidden rounded-2xl border bg-card">
        {/* Mobile heading */}
        <div className="bg-secondary px-4 py-3 font-heading text-lg font-medium lg:hidden">
          Detail Item
        </div>

        {/* Area tabel: scroll horizontal di mobile agar grid tidak terpotong */}
        <div className="overflow-x-auto">
          {/* Table header */}
          <div
            className={cn(
              ITEM_GRID,
              'hidden w-full min-w-[34rem] bg-secondary px-3 py-3 text-xs font-medium sm:text-sm lg:grid lg:min-w-0'
            )}
          >
            <span>Item</span>
            <span className="text-center">Jumlah</span>
            <span className="text-right">Harga Satuan</span>
            <span className="text-right">Subtotal</span>
          </div>

          {/* Table body */}
          {items.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Transaksi ini tidak memiliki rincian item.
            </p>
          ) : (
            <ul className="w-full min-w-[34rem] divide-y lg:min-w-0">
              {items.map((item) => (
                <li
                  key={item.id}
                  className={cn(
                    ITEM_GRID,
                    'w-full px-3 py-4 text-xs tabular-nums sm:text-sm'
                  )}
                >
                  {/* Item name */}
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground lg:size-10"
                    >
                      <Package className="size-4 lg:size-5" />
                    </span>

                    <span className="min-w-0 font-medium whitespace-normal break-normal">
                      {item.itemName}

                      {item.note ? (
                        <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                          {item.note}
                        </span>
                      ) : null}
                    </span>
                  </div>

                  {/* Quantity */}
                  <span className="text-center whitespace-nowrap">
                    {formatQuantity(item.quantity)} {item.unit}
                  </span>

                  {/* Unit price */}
                  <span className="text-right whitespace-nowrap">
                    {formatRupiah(item.unitPrice)}
                  </span>

                  {/* Subtotal */}
                  <span className="text-right whitespace-nowrap">
                    {formatRupiah(item.quantity * item.unitPrice)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Total */}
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
