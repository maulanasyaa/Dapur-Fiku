// src/components/transaction-history/TransactionHistoryList.tsx
// Public API: menyusun card list (mobile) + table (desktop) + pagination.
import { cn } from '@/lib/utils';
import type {
  PaginationState,
  Transaction,
  TransactionCallbacks,
} from '@/types/transaction';

import { TransactionCardList } from './TransactionCardList';
import { TransactionPagination } from './TransactionPagination';
import { TransactionTable } from './TransactionTable';

export interface TransactionHistoryListProps
  extends PaginationState,
    TransactionCallbacks {
  transactions: Transaction[];
  className?: string;
}

export function TransactionHistoryList({
  transactions,
  page,
  pageSize,
  total,
  onPageChange,
  onEdit,
  onDelete,
  onSelect,
  className,
}: TransactionHistoryListProps) {
  return (
    <div
      className={cn(
        'text-card-foreground lg:overflow-hidden lg:rounded-2xl lg:border lg:bg-card lg:shadow-xs',
        className
      )}
    >
      <TransactionCardList
        className="lg:hidden"
        transactions={transactions}
        onSelect={onSelect}
      />

      <div className="hidden lg:block">
        <TransactionTable
          transactions={transactions}
          onSelect={onSelect}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </div>

      <TransactionPagination
        className="flex flex-col items-center gap-3 pt-4 lg:flex-row lg:justify-between lg:border-t lg:px-6 lg:py-4"
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={onPageChange}
      />
    </div>
  );
}
