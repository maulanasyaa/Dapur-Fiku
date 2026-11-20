// src/components/shared/TransactionDetail.tsx
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';
import {
  Calendar,
  Clock,
  FileText,
  Info,
  Megaphone,
  Package,
  Pencil,
  Receipt,
  ShoppingCart,
  SquareCheck,
  Tag,
  Trash2,
  User,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

// type (mengikuti ERD: tabel transactions + transaction_items)
type TransactionType = 'penjualan' | 'pembelian-bahan' | 'pengeluaran';
type PaymentStatus = 'lunas' | 'menunggu';

export interface TransactionItem {
  id: string;
  transactionId: string;
  ingredientId: string;
  itemName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface TransactionDetailData {
  id: string;
  userId: string;
  type: TransactionType;
  /** DATE, mis. "2026-11-12" (tanpa jam) */
  date: string;
  category: string;
  description: string | null;
  customerName: string | null;
  paymentStatus: PaymentStatus;
  source: string;
  /** TIMESTAMPTZ (ISO 8601). Jam transaksi diambil dari sini. */
  createdAt: string;
  updatedAt: string;
  /**
   * Belum ada di ERD. Dipakai hanya jika transaksi tidak punya item
   * (mis. pengeluaran). Disarankan menambah kolom `total_amount`.
   */
  totalAmount?: number | null;
  items: TransactionItem[];
}

interface TransactionDetailProps {
  transaction: TransactionDetailData;
  onEdit?: (transaction: TransactionDetailData) => void;
  onDelete?: (transaction: TransactionDetailData) => void;
  /** Tombol Edit & Hapus selalu tampil; set false untuk menyembunyikan. */
  showActions?: boolean;
}

interface TransactionDetailDialogProps extends Pick<
  TransactionDetailProps,
  'onEdit' | 'onDelete' | 'showActions'
> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null saat data belum tersedia */
  transaction: TransactionDetailData | null;
  isLoading?: boolean;
}

// type: baris database (snake_case) + mapper
interface TransactionItemRow {
  id: string;
  transaction_id: string;
  ingredient_id: string;
  item_name: string;
  quantity: number | string; // NUMERIC bisa datang sebagai string
  unit: string;
  unit_price: number | string;
}

interface TransactionRow {
  id: string;
  user_id: string;
  type: TransactionType;
  date: string;
  category: string;
  description: string | null;
  customer_name: string | null;
  payment_status: PaymentStatus;
  source: string;
  created_at: string;
  updated_at: string;
  total_amount?: number | string | null;
  transaction_items?: TransactionItemRow[];
}

// This module intentionally exports a data mapper alongside its UI components.
// eslint-disable-next-line react-refresh/only-export-components
export function mapTransactionDetail(
  row: TransactionRow
): TransactionDetailData {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    date: row.date,
    category: row.category,
    description: row.description,
    customerName: row.customer_name,
    paymentStatus: row.payment_status,
    source: row.source,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    totalAmount: row.total_amount == null ? null : Number(row.total_amount),
    items: (row.transaction_items ?? []).map((item) => ({
      id: item.id,
      transactionId: item.transaction_id,
      ingredientId: item.ingredient_id,
      itemName: item.item_name,
      quantity: Number(item.quantity),
      unit: item.unit,
      unitPrice: Number(item.unit_price),
    })),
  };
}

// constants
const SUCCESS_STYLE =
  'bg-success/15 text-[oklch(0.42_0.12_149)] dark:text-success';
const WARNING_STYLE =
  'bg-warning/20 text-[oklch(0.45_0.1_60)] dark:text-warning';

const TYPE_CONFIG: Record<
  TransactionType,
  {
    label: string;
    icon: LucideIcon;
    sign: '+' | '-';
    badge: string;
    amount: string;
  }
> = {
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

const STATUS_CONFIG: Record<PaymentStatus, { label: string; badge: string }> = {
  lunas: { label: 'Lunas', badge: SUCCESS_STYLE },
  menunggu: { label: 'Menunggu', badge: WARNING_STYLE },
};

// Kolom tabel item: sempit di mobile, lebih lega di layar besar.
const ITEM_GRID =
  'grid grid-cols-[minmax(0,1fr)_3.25rem_4rem_4.5rem] items-center gap-x-2 lg:grid-cols-[minmax(0,1fr)_6rem_8rem_8rem] lg:gap-x-4';

// helpers
const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});
const quantityFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 3,
});

const formatRupiah = (value: number) => `Rp ${rupiahFormatter.format(value)}`;
const formatQuantity = (value: number) => quantityFormatter.format(value);

// `date` bertipe DATE: pakai parseISO agar tidak bergeser zona waktu.
const formatShortDate = (date: string) =>
  format(parseISO(date), 'd MMM yyyy', { locale: id });
const formatTime = (timestamp: string) => format(new Date(timestamp), 'HH:mm');
const formatDateTime = (timestamp: string) =>
  format(new Date(timestamp), 'd MMM yyyy • HH:mm', { locale: id });

// Label zona waktu Indonesia dari offset perangkat (WIB/WITA/WIT).
function getTimeZoneLabel(timestamp: string) {
  switch (-new Date(timestamp).getTimezoneOffset()) {
    case 420:
      return 'WIB';
    case 480:
      return 'WITA';
    case 540:
      return 'WIT';
    default:
      return '';
  }
}

function getTotal({ items, totalAmount }: TransactionDetailData) {
  if (items.length > 0) {
    return items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  }
  return totalAmount ?? 0;
}

// detail: building blocks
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

function Pill({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium',
        className
      )}
    >
      {children}
    </span>
  );
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="flex shrink-0 items-center gap-3 text-foreground">
        <Icon aria-hidden className="size-[18px] text-muted-foreground" />
        {label}
      </dt>
      <dd className="min-w-0 text-right font-medium break-words">{children}</dd>
    </div>
  );
}

// detail: summary (badge tipe + nominal)
function TransactionSummary({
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

// detail: info
function TransactionInfo({
  transaction,
}: {
  transaction: TransactionDetailData;
}) {
  const status = STATUS_CONFIG[transaction.paymentStatus];

  return (
    <dl className="flex flex-col divide-y-0 border-t pt-3">
      <DetailRow icon={Calendar} label="Tanggal">
        {formatShortDate(transaction.date)} •{' '}
        {formatTime(transaction.createdAt)}
      </DetailRow>
      {transaction.customerName && (
        <DetailRow icon={User} label="Pelanggan">
          {transaction.customerName}
        </DetailRow>
      )}
      <DetailRow icon={Megaphone} label="Sumber">
        <Pill className="bg-secondary text-secondary-foreground capitalize">
          {transaction.source}
        </Pill>
      </DetailRow>
      <DetailRow icon={SquareCheck} label="Status Pembayaran">
        <Pill className={status.badge}>{status.label}</Pill>
      </DetailRow>
      <DetailRow icon={Tag} label="Kategori">
        <span className="capitalize">
          {transaction.category.replace(/-/g, ' ')}
        </span>
      </DetailRow>
      {transaction.description && (
        <DetailRow icon={FileText} label="Deskripsi">
          {transaction.description}
        </DetailRow>
      )}
    </dl>
  );
}

// detail: catatan waktu (hanya layar besar, mengikuti desain)
function TransactionRecordedNote({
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

// detail: items (tabel)
function TransactionItemList({
  transaction,
}: {
  transaction: TransactionDetailData;
}) {
  const { items } = transaction;
  const type = TYPE_CONFIG[transaction.type];

  return (
    <section className="flex flex-col gap-4">
      <SectionTitle className="hidden lg:block">Detail Item</SectionTitle>

      <div className="overflow-hidden rounded-2xl border bg-card">
        {/* Judul kartu (mobile) / header kolom (desktop) */}
        <div className="bg-secondary px-4 py-3 font-heading text-lg font-medium lg:hidden">
          Detail Item
        </div>
        <div
          className={cn(
            ITEM_GRID,
            'hidden bg-secondary px-4 py-3 text-sm font-medium lg:grid'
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
                  'px-4 py-3 text-xs tabular-nums lg:py-4 lg:text-sm'
                )}
              >
                <div className="flex min-w-0 items-center gap-2 lg:gap-3">
                  <span
                    aria-hidden
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground lg:size-10"
                  >
                    <Package className="size-3.5 lg:size-5" />
                  </span>
                  <span className="min-w-0 font-medium break-words">
                    {item.itemName}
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

// detail: aksi (footer tetap di bawah, di luar area scroll)
function TransactionActions({
  transaction,
  onEdit,
  onDelete,
  showActions = true,
}: TransactionDetailProps) {
  if (!showActions) return null;

  return (
    <div className="flex shrink-0 gap-3 border-t bg-card px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:justify-end lg:px-6 lg:pb-4">
      <Button
        variant="outline"
        className="h-12 flex-1 rounded-full text-base lg:h-11 lg:flex-none lg:px-8"
        onClick={() => onEdit?.(transaction)}
      >
        <Pencil className="size-4" />
        Edit
      </Button>
      <Button
        variant="destructive"
        className="h-12 flex-1 rounded-full bg-expense text-base text-expense-foreground hover:bg-expense/90 lg:h-11 lg:flex-none lg:px-8"
        onClick={() => onDelete?.(transaction)}
      >
        <Trash2 className="size-4" />
        Hapus
      </Button>
    </div>
  );
}

// detail: content (bisa dipakai langsung di halaman/route sendiri)
// Mobile-first: satu kolom. lg: kiri = ringkasan + info, kanan = item.
// Area isi bisa di-scroll, tombol aksi selalu terlihat di bawah.
export function TransactionDetail({
  transaction,
  onEdit,
  onDelete,
  showActions,
}: TransactionDetailProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-0">
          <div className="flex flex-col gap-4 lg:border-r lg:pr-6">
            <TransactionSummary transaction={transaction} />
            <TransactionInfo transaction={transaction} />
            <TransactionRecordedNote transaction={transaction} />
          </div>
          <div className="lg:pl-6">
            <TransactionItemList transaction={transaction} />
          </div>
        </div>
      </div>

      <TransactionActions
        transaction={transaction}
        onEdit={onEdit}
        onDelete={onDelete}
        showActions={showActions}
      />
    </div>
  );
}

// detail: loading
function TransactionDetailSkeleton() {
  return (
    <div
      className="flex min-h-0 flex-1 animate-pulse flex-col gap-6 overflow-y-auto p-4 lg:grid lg:grid-cols-[22rem_1fr] lg:gap-0 lg:p-6"
      aria-busy
    >
      <div className="flex flex-col gap-4 lg:pr-6">
        <div className="h-10 w-40 rounded-full bg-muted" />
        <div className="h-12 w-56 rounded-lg bg-muted" />
        <div className="h-48 w-full rounded-xl bg-muted" />
      </div>
      <div className="flex flex-col gap-4 lg:pl-6">
        <div className="hidden h-8 w-40 rounded-lg bg-muted lg:block" />
        <div className="h-56 w-full rounded-2xl bg-muted" />
      </div>
    </div>
  );
}

// detail: modal
// Mobile-first: bottom sheet (menempel di bawah, sudut atas membulat).
// lg: modal 2 kolom di tengah layar.
export function TransactionDetailDialog({
  open,
  onOpenChange,
  transaction,
  isLoading = false,
  onEdit,
  onDelete,
  showActions,
}: TransactionDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          'flex flex-col gap-0 overflow-hidden bg-card p-0',
          // ukuran
          'max-h-[90dvh] w-full max-w-none sm:max-w-none',
          'lg:max-h-[calc(100dvh-2rem)] lg:w-[calc(100%-2rem)] lg:max-w-4xl',
          // posisi: bottom sheet di mobile, tengah layar di lg
          'top-auto bottom-0 left-0 translate-x-0 translate-y-0 rounded-t-3xl rounded-b-none',
          'lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-2xl',
          // tombol close bawaan shadcn: bulat dengan latar secondary
          '[&>button]:top-4 [&>button]:right-4 [&>button]:flex [&>button]:size-10 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-secondary [&>button]:opacity-100 [&>button]:hover:bg-accent [&>button_svg]:size-5 lg:[&>button]:top-5 lg:[&>button]:right-6'
        )}
      >
        <DialogHeader className="relative shrink-0 gap-0 px-4 pt-9 pr-16 pb-4 text-left lg:border-b lg:px-6 lg:py-5">
          <span
            aria-hidden
            className="absolute top-2.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-border lg:hidden"
          />
          <DialogTitle className="font-heading text-2xl font-semibold lg:text-3xl">
            Detail Transaksi
          </DialogTitle>
          <DialogDescription className="sr-only">
            Rincian lengkap transaksi ini.
          </DialogDescription>
        </DialogHeader>

        {isLoading || !transaction ? (
          <TransactionDetailSkeleton />
        ) : (
          <TransactionDetail
            transaction={transaction}
            onEdit={onEdit}
            onDelete={onDelete}
            showActions={showActions}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/*
Contoh pemakaian di TransactionHistory.tsx:

const [selected, setSelected] = useState<TransactionDetailData | null>(null);
const [openDetail, setOpenDetail] = useState(false);

// Saat kartu diketuk / baris dipilih: ambil detail dari API, lalu
// setSelected(mapTransactionDetail(row)); setOpenDetail(true);

<TransactionDetailDialog
  open={openDetail}
  onOpenChange={setOpenDetail}
  transaction={selected}
  onEdit={(t) => console.log('ubah', t.id)}
  onDelete={(t) => console.log('hapus', t.id)}
/>

Contoh query (Supabase):
supabase
  .from('transactions')
  .select('*, transaction_items(*)')
  .eq('id', transactionId)
  .single();
*/
