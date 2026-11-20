import { cn } from '@/lib/utils';
import type { TransactionDetailData } from '@/types/transaction';

import { TYPE_CONFIG } from '../transactionConfig';
import { formatRupiah, getTotal } from '../formatters';

export function TransactionSummary({
  transaction,
}: {
  transaction: TransactionDetailData;
}) {
  const type = TYPE_CONFIG[transaction.type];
  const TypeIcon = type.icon;

  return (
    <section className="flex flex-col items-start gap-3">
      <span
        className={cn(
          'inline-flex items-center gap-2 rounded-full px-4 py-2 font-heading text-lg font-medium',
          type.badge
        )}
      >
        <TypeIcon aria-hidden className="size-5" />
        {type.label}
      </span>

      <p
        className={cn(
          'font-heading text-4xl font-semibold tabular-nums lg:text-5xl',
          type.amount
        )}
      >
        {type.sign} {formatRupiah(getTotal(transaction))}
      </p>
    </section>
  );
}
