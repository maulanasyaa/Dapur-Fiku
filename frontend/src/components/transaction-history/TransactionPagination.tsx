import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { PaginationState } from '@/types/transaction';

type PageItem = number | 'ellipsis';

function getPageItems(current: number, totalPages: number): PageItem[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const items: PageItem[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) items.push('ellipsis');
  for (let page = start; page <= end; page++) items.push(page);
  if (end < totalPages - 1) items.push('ellipsis');
  items.push(totalPages);

  return items;
}

export function TransactionPagination({
  page,
  pageSize,
  total,
  onPageChange,
  className,
}: PaginationState & { className?: string }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  if (total === 0) return null;

  return (
    <div className={className}>
      <p
        role="status"
        aria-live="polite"
        className="text-sm text-muted-foreground"
      >
        Menampilkan {from}–{to} dari {total} transaksi
      </p>

      <nav className="flex items-center gap-2" aria-label="Paginasi">
        <Button
          variant="outline"
          size="icon"
          className="size-11 rounded-lg bg-card lg:size-9"
          aria-label="Halaman sebelumnya"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </Button>

        <div className="hidden items-center gap-2 lg:flex">
          {getPageItems(page, totalPages).map((item, index) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className="px-1 text-sm text-muted-foreground"
              >
                …
              </span>
            ) : (
              <Button
                key={item}
                variant={item === page ? 'default' : 'outline'}
                size="icon"
                aria-label={`Halaman ${item}`}
                aria-current={item === page ? 'page' : undefined}
                onClick={() => item !== page && onPageChange(item)}
                className={cn(
                  'size-9 rounded-lg',
                  item === page
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'bg-card'
                )}
              >
                {item}
              </Button>
            )
          )}
        </div>

        <span className="text-sm text-muted-foreground lg:hidden">
          Halaman {page} dari {totalPages}
        </span>

        <Button
          variant="outline"
          size="icon"
          className="size-11 rounded-lg bg-card lg:size-9"
          aria-label="Halaman berikutnya"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </Button>
      </nav>
    </div>
  );
}
