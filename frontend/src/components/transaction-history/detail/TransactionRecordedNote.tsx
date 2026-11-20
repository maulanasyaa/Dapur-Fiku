import { Clock, Info } from 'lucide-react';

import type { TransactionDetailData } from '@/types/transaction';

import { formatDateTime, getTimeZoneLabel } from '../formatters';

export function TransactionRecordedNote({
  transaction,
}: {
  transaction: TransactionDetailData;
}) {
  const edited = transaction.updatedAt !== transaction.createdAt;
  const zone = getTimeZoneLabel(transaction.createdAt);

  return (
    <div className="mt-auto hidden items-center gap-3 rounded-xl bg-secondary px-4 py-3 text-sm lg:flex">
      <Info aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">Dicatat pada</p>
        <p className="text-muted-foreground">
          {formatDateTime(transaction.createdAt)}
          {zone && ` (${zone})`}
        </p>
        {edited && (
          <p className="mt-1 text-xs text-muted-foreground">
            Diperbarui {formatDateTime(transaction.updatedAt)}
          </p>
        )}
      </div>
      <Clock aria-hidden className="size-5 shrink-0 text-muted-foreground" />
    </div>
  );
}
