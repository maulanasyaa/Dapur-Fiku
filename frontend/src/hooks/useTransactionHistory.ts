import { endOfDay, isWithinInterval, startOfDay } from 'date-fns';
import { useMemo, useState } from 'react';

import type {
  PaginationState,
  Transaction,
  TransactionFilters,
} from '@/types/transaction';

export const PAGE_SIZE = 10;

const MOCK_TRANSACTIONS: Transaction[] = [
  { id: '1', date: '2026-11-12T14:32:00', type: 'penjualan', description: 'Pelanggan: Budi Santoso', amount: 245000, status: 'lunas' },
  { id: '2', date: '2026-11-11T10:15:00', type: 'pembelian-bahan', description: 'Beras 5kg, Ayam 1kg', amount: 120000, status: 'menunggu' },
  { id: '3', date: '2026-11-10T16:20:00', type: 'pengeluaran', description: 'Gas & Listrik', amount: 50000, status: 'lunas' },
  { id: '4', date: '2026-11-09T13:10:00', type: 'penjualan', description: 'Pelanggan: Sari Dewi', amount: 180000, status: 'lunas' },
  { id: '5', date: '2026-11-08T09:05:00', type: 'penjualan', description: 'Pelanggan: Andi Wijaya', amount: 95000, status: 'lunas' },
  { id: '6', date: '2026-11-07T11:40:00', type: 'pembelian-bahan', description: 'Minyak goreng 5L, Telur 2kg', amount: 165000, status: 'lunas' },
  { id: '7', date: '2026-11-06T15:25:00', type: 'penjualan', description: 'Pelanggan: Rina Lestari', amount: 310000, status: 'menunggu' },
  { id: '8', date: '2026-11-05T08:50:00', type: 'pengeluaran', description: 'Air & Kebersihan', amount: 35000, status: 'lunas' },
  { id: '9', date: '2026-11-04T17:10:00', type: 'penjualan', description: 'Pelanggan: Dedi Kurniawan', amount: 142000, status: 'lunas' },
  { id: '10', date: '2026-11-03T10:30:00', type: 'pembelian-bahan', description: 'Sayur & Bumbu', amount: 88000, status: 'lunas' },
  { id: '11', date: '2026-11-02T14:00:00', type: 'penjualan', description: 'Pelanggan: Maya Putri', amount: 205000, status: 'lunas' },
  { id: '12', date: '2026-11-01T12:15:00', type: 'pengeluaran', description: 'Sewa tempat', amount: 500000, status: 'lunas' },
];

function filterTransactions(
  transactions: Transaction[],
  { dateRange, categories }: TransactionFilters
) {
  const allCategories = categories.includes('all');
  const from = dateRange?.from;
  const to = dateRange?.to ?? dateRange?.from;

  return transactions.filter((transaction) => {
    if (!allCategories && !categories.includes(transaction.type)) return false;
    if (from && to) {
      return isWithinInterval(new Date(transaction.date), {
        start: startOfDay(from),
        end: endOfDay(to),
      });
    }
    return true;
  });
}

export interface TransactionMutations {
  updateTransaction: (updated: Transaction) => void;
  deleteTransaction: (id: string) => void;
}

/**
 * State transaksi + filter/pagination.
 * `source` bersifat hidup (state) sehingga edit/hapus langsung tercermin.
 */
export function useTransactionHistory({
  dateRange,
  categories,
  source = MOCK_TRANSACTIONS,
  pageSize = PAGE_SIZE,
}: TransactionFilters & { source?: Transaction[]; pageSize?: number }) {
  const [transactions, setTransactions] = useState<Transaction[]>(source);

  const updateTransaction = (updated: Transaction) =>
    setTransactions((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );

  const deleteTransaction = (id: string) =>
    setTransactions((prev) => prev.filter((t) => t.id !== id));

  const filterKey = `${dateRange?.from?.getTime()}|${dateRange?.to?.getTime()}|${categories.join(',')}`;
  const [pagination, setPagination] = useState({
    filterKey,
    page: 1,
  });
  const page = pagination.filterKey === filterKey ? pagination.page : 1;
  const onPageChange = (nextPage: number) =>
    setPagination({ filterKey, page: nextPage });

  const filtered = useMemo(
    () =>
      [...filterTransactions(transactions, { dateRange, categories })].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [transactions, dateRange, categories]
  );

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);

  return {
    transactions: filtered.slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize
    ),
    page: currentPage,
    pageSize,
    total,
    onPageChange,
    updateTransaction,
    deleteTransaction,
  } satisfies PaginationState &
    { transactions: Transaction[] } &
    TransactionMutations;
}
