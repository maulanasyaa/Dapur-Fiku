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

  return (
    <div className={className}>
      <p className="text-sm text-muted-foreground">
        Menampilkan {from}–{to} dari {total} transaksi
      </p>

      <nav className="flex items-center gap-2" aria-label="Paginasi">
        <Button
          variant="outline"
          size="icon"
          className="size-9 rounded-lg bg-card"
          aria-label="Halaman sebelumnya"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" />
        </Button>

        {getPageItems(page, totalPages).map((item, index) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${index}`}
              aria-hidden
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
              onClick={() => onPageChange(item)}
              className={cn(
                'size-9 rounded-lg',
                item === page
                  ? 'bg-[oklch(0.42_0.05_60)] text-primary-foreground hover:bg-[oklch(0.36_0.05_60)] dark:bg-primary dark:hover:bg-primary-hover'
                  : 'bg-card'
              )}
            >
              {item}
            </Button>
          )
        )}

        <Button
          variant="outline"
          size="icon"
          className="size-9 rounded-lg bg-card"
          aria-label="Halaman berikutnya"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="size-4" />
        </Button>
      </nav>
    </div>
  );
}
