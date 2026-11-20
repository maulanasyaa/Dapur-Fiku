import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import {
  ChevronRight,
  ChevronLeft,
  Package,
  Pencil,
  Receipt,
  ShoppingCart,
  Trash2,
  type LucideIcon,
} from 'lucide-react';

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

export type TransactionType = 'penjualan' | 'pembelian-bahan' | 'pengeluaran';
export type PaymentStatus = 'lunas' | 'menunggu';

export interface Transaction {
  id: string;
  date: string;
  type: TransactionType;
  description: string;
  amount: number;
  status: PaymentStatus;
}

export interface TransactionActions {
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
  onSelect?: (transaction: Transaction) => void;
}

export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export interface TransactionHistoryListProps
  extends PaginationState,
    TransactionActions {
  transactions: Transaction[];
  className?: string;
}

const EMPTY_MESSAGE = 'Tidak ada transaksi yang sesuai.';
const SUCCESS_STYLE =
  'bg-success/15 text-[oklch(0.42_0.12_149)] dark:text-success';
const WARNING_STYLE =
  'bg-warning/20 text-[oklch(0.45_0.1_60)] dark:text-warning';

interface TypeConfig {
  label: string;
  icon: LucideIcon;
  sign: '+' | '-';
  badge: string;
  amount: string;
}

const TYPE_CONFIG: Record<TransactionType, TypeConfig> = {
  penjualan: {
    label: 'Penjualan',
    icon: ShoppingCart,
    sign: '+',
    badge: SUCCESS_STYLE,
    amount: 'text-[oklch(0.45_0.13_149)] dark:text-success',
  },
  'pembelian-bahan': {
    label: 'Pembelian Bahan',
    icon: Package,
    sign: '-',
    badge: WARNING_STYLE,
    amount: 'text-expense',
  },
  pengeluaran: {
    label: 'Pengeluaran',
    icon: Receipt,
    sign: '-',
    badge: 'bg-expense/12 text-expense',
    amount: 'text-expense',
  },
};

const STATUS_CONFIG: Record<
  PaymentStatus,
  { label: string; badge: string }
> = {
  lunas: { label: 'Lunas', badge: SUCCESS_STYLE },
  menunggu: { label: 'Menunggu', badge: WARNING_STYLE },
};

const rupiahFormatter = new Intl.NumberFormat('id-ID');
const formatRupiah = (value: number) => `Rp ${rupiahFormatter.format(value)}`;
const formatDate = (date: Date) => format(date, 'd MMM yyyy', { locale: id });
const formatTime = (date: Date) => format(date, 'HH:mm');

function TransactionCardList({
  transactions,
  onSelect,
  className,
}: Pick<TransactionActions, 'onSelect'> & {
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
        const date = new Date(trx.date);
        const { label, icon: Icon, badge, amount, sign } =
          TYPE_CONFIG[trx.type];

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
                  {formatDate(date)} • {formatTime(date)}
                </span>
                <span className="block truncate text-sm text-muted-foreground">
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

const TABLE_HEAD = 'font-medium text-foreground';

function TransactionTable({
  transactions,
  onSelect,
  onEdit,
  onDelete,
}: Pick<TransactionActions, 'onSelect' | 'onEdit' | 'onDelete'> & {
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
            const date = new Date(trx.date);
            const type = TYPE_CONFIG[trx.type];
            const status = STATUS_CONFIG[trx.status];
            const TypeIcon = type.icon;

            return (
              <TableRow
                key={trx.id}
                className="h-[63px] cursor-pointer"
                tabIndex={0}
                onClick={() => onSelect?.(trx)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect?.(trx);
                  }
                }}
              >
                <TableCell className="pl-6">
                  <div className="leading-tight font-medium">
                    {formatDate(date)}
                  </div>
                  <div className="text-sm leading-tight text-muted-foreground">
                    {formatTime(date)}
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
                <TableCell className="max-w-[220px] truncate">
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
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full px-4 py-1.5 text-sm font-medium',
                      status.badge
                    )}
                  >
                    {status.label}
                  </span>
                </TableCell>
                <TableCell className="pr-6">
                  <div className="flex items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-9 rounded-lg bg-secondary/60"
                      aria-label={`Ubah transaksi ${trx.description}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onEdit?.(trx);
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-9 rounded-lg bg-secondary/60"
                      aria-label={`Hapus transaksi ${trx.description}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onDelete?.(trx);
                      }}
                    >
                      <Trash2 className="size-4" />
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

function TransactionPagination({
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
