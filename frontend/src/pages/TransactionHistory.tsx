import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { Calendar as CalendarIcon, LayoutGrid } from 'lucide-react';
import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { toast } from 'sonner';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { useAppPreferences } from '@/providers/app-preferences';
import { DeleteTransactionDialog } from '@/components/transaction-history/DeleteTransactionDialog';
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
import { useTransactionHistory } from '@/hooks/useTransactionHistory';
import type { Transaction } from '@/types/transaction';

interface TransactionHistoryProps {
  dateRange?: DateRange;
  categories: string[];
}

const CATEGORY_LABELS: Record<string, { label: string; className: string }> = {
  penjualan: {
    label: 'Penjualan',
    className:
      'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400',
  },
  'pembelian-bahan': {
    label: 'Pembelian Bahan',
    className:
      'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-400',
  },
  pengeluaran: {
    label: 'Pengeluaran',
    className: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400',
  },
};

/** Konversi `TransactionDetailData` kembali ke `Transaction` flat (untuk edit/hapus). */
function dbToFlat(detail: TransactionDetailData): Transaction {
  return {
    id: detail.id,
    date: detail.date,
    type: detail.type,
    description: detail.description ?? '',
    amount: detail.totalAmount ?? 0,
    status: detail.paymentStatus,
  };
}

function TransactionHistory() {
  // Subscribe ke preferensi agar format uang/tanggal re-render saat berubah.
  useAppPreferences();
  const [openDate, setOpenDate] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>();
  const [openCategory, setOpenCategory] = useState(false);
  const [categories, setCategories] = useState<string[]>(['all']);
  const [selectedTransaction, setSelectedTransaction] =
    useState<TransactionDetailData | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const dateTriggerName =
    dateRange?.from && dateRange.to
      ? `${format(dateRange.from, 'd MMM yyyy', { locale: id })} - ${format(dateRange.to, 'd MMM yyyy', { locale: id })}`
      : dateRange?.from
        ? format(dateRange.from, 'd MMM yyyy', { locale: id })
        : 'Semua Tanggal';

  const activeCategory =
    categories.length === 1 ? CATEGORY_LABELS[categories[0]] : undefined;
  const categoryTriggerName = categories.includes('all')
    ? 'Semua Kategori'
    : categories.length === 1
      ? activeCategory?.label
      : `${categories.length} Kategori`;

  const historyProps: TransactionHistoryProps = { dateRange, categories };
  const history = useTransactionHistory(historyProps);

  const openTransactionDetail = (transaction: Transaction) => {
    setSelectedTransaction({
      id: transaction.id,
      userId: 'current-user',
      type: transaction.type,
      date: transaction.date.slice(0, 10),
      category: transaction.type,
      description: transaction.description,
      customerName: transaction.description.startsWith('Pelanggan: ')
        ? transaction.description.replace('Pelanggan: ', '')
        : null,
      paymentStatus: transaction.status,
      source: 'manual',
      createdAt: transaction.date,
      updatedAt: transaction.date,
      totalAmount: transaction.amount,
      items: [],
    });
    setDetailOpen(true);
  };

  const handleEdit = (transaction: Transaction) => {
    setDetailOpen(false);
    setEditTarget(transaction);
  };

  const handleDeleteRequest = (transaction: Transaction) => {
    setDetailOpen(false);
    setDeleteTarget(transaction);
  };

  const handleSaveEdit = (updated: Transaction) => {
    history.updateTransaction(updated);
    setEditTarget(null);
    toast.success('Transaksi diperbarui', {
      description: `Perubahan pada "${updated.description}" sudah disimpan.`,
    });
  };

  const handleConfirmDelete = (transaction: Transaction) => {
    history.deleteTransaction(transaction.id);
    setDeleteTarget(null);
    toast.success('Transaksi dihapus', {
      description: `"${transaction.description}" sudah dihapus.`,
    });
  };

  return (
    <AppSidebar>
      <div className="mx-auto w-full max-w-md px-4 py-4 sm:max-w-xl lg:max-w-6xl lg:px-8 lg:py-8">
        <header className="mb-4 flex flex-col lg:mb-8">
          <h1 className="font-heading text-3xl font-semibold lg:text-5xl">
            Riwayat Transaksi
          </h1>
          <p className="mt-1 text-muted-foreground">
            Lihat semua transaksi Anda di sini
          </p>

          <div className="flex flex-row gap-2">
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
              triggerClassName={activeCategory?.className}
              popoverTriggerName={categoryTriggerName}
              popoverContent={
                <CategoryPopoverContent
                  value={categories}
                  onValueChange={setCategories}
                />
              }
            />
          </div>
        </header>

        <TransactionHistoryList
          {...history}
          onSelect={openTransactionDetail}
          onEdit={handleEdit}
          onDelete={handleDeleteRequest}
        />
      </div>

      <TransactionDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        transaction={selectedTransaction}
        onEdit={(detail) => handleEdit(dbToFlat(detail))}
        onDelete={(detail) => handleDeleteRequest(dbToFlat(detail))}
      />

      <EditTransactionDialog
        open={editTarget !== null}
        onOpenChange={(open) => !open && setEditTarget(null)}
        transaction={editTarget}
        onSave={handleSaveEdit}
      />

      <DeleteTransactionDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        transaction={deleteTarget}
        onConfirm={handleConfirmDelete}
      />
    </AppSidebar>
  );
}

export default TransactionHistory;
