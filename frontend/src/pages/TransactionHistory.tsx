import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  Inbox,
  LayoutGrid,
  RefreshCw,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { useAppPreferences } from '@/providers/app-preferences';
import {
  DeleteTransactionDialog,
  type DeleteTarget,
} from '@/components/transaction-history/DeleteTransactionDialog';
import { EditTransactionDialog } from '@/components/transaction-history/EditTransactionDialog';
import {
  TransactionDetailDialog,
  type TransactionDetailData,
} from '@/components/transaction-history/TransactionDetail';
import {
  CalendarRangeSingleMonth,
  CategoryPopoverContent,
  PopoverComponent,
} from '@/components/transaction-history/TransactionFilters';
import { TransactionHistoryList } from '@/components/transaction-history/TransactionHistoryList';
import { getTypeConfig } from '@/components/transaction-history/transactionConfig';
import { SummaryDialog } from '@/components/transaction-history/SummaryDialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
  fetchTransactionDetail,
  useTransactionHistory,
} from '@/hooks/useTransactionHistory';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Transaction, TransactionFilters } from '@/types/transaction';

function HistoryListSkeleton() {
  return (
    <div className="space-y-4">
      {/* Mobile: kartu transaksi */}
      <div className="space-y-2 motion-safe:animate-pulse lg:hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border bg-card p-4"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: tabel + pagination */}
      <div className="hidden overflow-hidden rounded-2xl border bg-card lg:block">
        <div className="grid grid-cols-[minmax(0,1.6fr)_8rem_7rem_7rem_auto] items-center gap-4 border-b bg-secondary px-6 py-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
        <div className="divide-y">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="grid grid-cols-[minmax(0,1.6fr)_8rem_7rem_7rem_auto] items-center gap-4 px-6 py-4"
            >
              {Array.from({ length: 5 }).map((__, j) => (
                <Skeleton key={j} className="h-4 w-full" />
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t px-6 py-4">
          <Skeleton className="h-4 w-40" />
          <div className="flex gap-2">
            {[0, 1, 2].map((k) => (
              <Skeleton key={k} className="h-9 w-9 rounded-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  hasActiveFilters,
  onClearFilters,
}: {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border bg-card px-6 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Inbox aria-hidden="true" className="size-5" />
      </div>
      <div className="space-y-1">
        <p className="font-medium">
          {hasActiveFilters
            ? 'Tidak ada transaksi yang cocok'
            : 'Belum ada transaksi'}
        </p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {hasActiveFilters
            ? 'Coba ubah atau hapus filter untuk melihat transaksi lain.'
            : 'Transaksi yang kamu catat akan muncul di sini.'}
        </p>
      </div>
      {hasActiveFilters ? (
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          onClick={onClearFilters}
        >
          Hapus filter
        </Button>
      ) : (
        <Link
          to="/transactions"
          className={cn(buttonVariants({ variant: 'default' }), 'h-11 px-4')}
        >
          Catat transaksi
        </Link>
      )}
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-expense/30 bg-expense/10 px-6 py-10 text-center"
    >
      <div className="flex size-11 items-center justify-center rounded-full bg-expense/15 text-expense">
        <AlertCircle aria-hidden="true" className="size-5" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">Gagal memuat riwayat transaksi</p>
        <p className="max-w-sm text-xs text-muted-foreground">{message}</p>
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-11 px-4"
        onClick={onRetry}
      >
        <RefreshCw aria-hidden="true" className="size-4" />
        Coba lagi
      </Button>
    </div>
  );
}

function TransactionHistory() {
  // Subscribe ke preferensi agar format uang/tanggal re-render saat berubah.
  const { dateFormat } = useAppPreferences();
  const [openDate, setOpenDate] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>();
  const [openCategory, setOpenCategory] = useState(false);
  const [categories, setCategories] = useState<string[]>(['all']);
  const [selectedTransaction, setSelectedTransaction] =
    useState<TransactionDetailData | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const latestDetailId = useRef('');
  const [editTarget, setEditTarget] = useState<TransactionDetailData | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const dateTriggerName =
    dateRange?.from && dateRange.to
      ? `${format(dateRange.from, dateFormat, { locale: id })} - ${format(dateRange.to, dateFormat, { locale: id })}`
      : dateRange?.from
        ? format(dateRange.from, dateFormat, { locale: id })
        : 'Semua Tanggal';

  const activeCategory =
    categories.length === 1 ? getTypeConfig(categories[0]) : undefined;
  const categoryTriggerName = categories.includes('all')
    ? 'Semua Kategori'
    : categories.length === 1
      ? (activeCategory?.label ?? 'Kategori')
      : `${categories.length} Kategori`;

  const hasActiveFilters =
    Boolean(dateRange?.from) || !categories.includes('all');

  const clearFilters = () => {
    setDateRange(undefined);
    setCategories(['all']);
    setOpenDate(false);
    setOpenCategory(false);
  };

  const summaryStartDate = dateRange?.from
    ? format(dateRange.from, 'yyyy-MM-dd')
    : undefined;
  const summaryEndDate = dateRange?.from
    ? format(dateRange.to ?? dateRange.from, 'yyyy-MM-dd')
    : undefined;

  const historyProps: TransactionFilters = { dateRange, categories };
  const history = useTransactionHistory(historyProps);

  const openTransactionDetail = async ({ id }: Transaction) => {
    latestDetailId.current = id;
    setSelectedTransaction(null); // dialog menampilkan skeleton
    setDetailOpen(true);
    try {
      const detail = await fetchTransactionDetail(id);
      // Abaikan jika pengguna sudah membuka transaksi lain.
      if (latestDetailId.current === id) setSelectedTransaction(detail);
    } catch (error) {
      if (latestDetailId.current !== id) return;
      setDetailOpen(false);
      toast.error(
        error instanceof Error ? error.message : 'Gagal memuat detail'
      );
    }
  };

  // Selalu ambil data terbaru agar `updatedAt` yang dikirim tidak usang.
  const openEdit = async ({ id }: { id: string }) => {
    try {
      const detail = await fetchTransactionDetail(id);
      setDetailOpen(false);
      setEditTarget(detail);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Gagal memuat transaksi'
      );
    }
  };

  const handleEditSaved = () => {
    setEditTarget(null);
    history.reload();
  };

  const openDelete = (target: DeleteTarget) => {
    setDetailOpen(false);
    setDeleteTarget(target);
  };

  // Error sengaja tidak ditangkap: dialog yang menampilkannya.
  const handleDelete = async (id: string) => {
    await api.delete(`/transactions/${id}`);
    setDeleteTarget(null);
    toast.success('Transaksi dihapus');
    // Baris terakhir di halaman ini: mundur satu halaman.
    if (history.transactions.length === 1 && history.page > 1) {
      history.onPageChange(history.page - 1);
    } else {
      history.reload();
    }
  };

  return (
    <AppSidebar>
      <div className="mx-auto w-full max-w-md px-4 py-4 sm:max-w-xl lg:max-w-6xl lg:px-8 lg:py-8">
        <header className="mb-4 flex flex-col lg:mb-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h1 className="font-heading text-3xl font-semibold lg:text-5xl">
                Riwayat Transaksi
              </h1>
              <p className="mt-1 text-muted-foreground">
                Lihat semua transaksi Anda di sini
              </p>
            </div>

            <Button
              type="button"
              onClick={() => setSummaryOpen(true)}
              className="h-11 w-fit bg-primary px-4 text-primary-foreground hover:bg-primary/90 lg:h-10"
            >
              Ringkasan
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <PopoverComponent
              openPopover={openDate}
              setOpenPopover={setOpenDate}
              popoverTriggerName={dateTriggerName}
              popoverContent={
                <CalendarRangeSingleMonth
                  value={dateRange}
                  onValueChange={setDateRange}
                />
              }
              icon={<CalendarIcon className="h-4 w-4" />}
            />

            <PopoverComponent
              openPopover={openCategory}
              setOpenPopover={setOpenCategory}
              icon={<LayoutGrid className="h-4 w-4" />}
              triggerClassName={activeCategory?.badge}
              popoverTriggerName={categoryTriggerName}
              popoverContent={
                <CategoryPopoverContent
                  value={categories}
                  onValueChange={setCategories}
                  onDone={() => setOpenCategory(false)}
                />
              }
            />

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                className="h-11 px-3 text-sm lg:h-10"
                onClick={clearFilters}
              >
                <X aria-hidden="true" className="size-4" />
                Hapus filter
              </Button>
            )}
          </div>
        </header>

        {history.isLoading ? (
          <HistoryListSkeleton />
        ) : history.error ? (
          <ErrorState message={history.error} onRetry={history.reload} />
        ) : history.transactions.length === 0 ? (
          <EmptyState
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearFilters}
          />
        ) : (
          <TransactionHistoryList
            {...history}
            onSelect={openTransactionDetail}
            onEdit={openEdit}
            onDelete={openDelete}
          />
        )}
      </div>

      <TransactionDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        transaction={selectedTransaction}
        onEdit={openEdit}
        onDelete={(detail) =>
          openDelete({ ...detail, amount: detail.totalAmount ?? 0 })
        }
      />

      {deleteTarget && (
        <DeleteTransactionDialog
          transaction={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}

      <EditTransactionDialog
        transaction={editTarget}
        onClose={() => setEditTarget(null)}
        onSaved={handleEditSaved}
      />

      <SummaryDialog
        open={summaryOpen}
        onOpenChange={setSummaryOpen}
        startDate={summaryStartDate}
        endDate={summaryEndDate}
      />
    </AppSidebar>
  );
}

export default TransactionHistory;
