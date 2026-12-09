import { format } from 'date-fns';
import { useEffect, useState } from 'react';

import { api } from '@/lib/api';
import type {
  PaymentStatus,
  Transaction,
  TransactionDetailData,
  TransactionFilters,
  TransactionType,
} from '@/types/transaction';

export const PAGE_SIZE = 10;

// Bentuk asli dari BE: Decimal dikembalikan sebagai string.
interface ApiTransaction {
  id: string;
  type: TransactionType;
  date: string;
  description: string | null;
  customerName: string | null;
  paymentStatus: PaymentStatus | null;
  totalAmount: string;
  createdAt: string;
  items: { itemName: string }[];
}

interface ApiTransactionList {
  data: ApiTransaction[];
  pagination: { total: number };
}

interface ApiTransactionDetail extends Omit<
  TransactionDetailData,
  'totalAmount' | 'items'
> {
  totalAmount: string;
  items: {
    id: string;
    transactionId: string;
    ingredientId: string | null;
    itemName: string;
    quantity: string;
    unit: string;
    note?: string | null;
    unitPrice: string;
  }[];
}

function toTransaction(data: ApiTransaction): Transaction {
  return {
    id: data.id,
    type: data.type,
    date: data.date.slice(0, 10),
    createdAt: data.createdAt,
    // Keterangan kosong: nama pelanggan, lalu nama item.
    description:
      data.description ||
      (data.customerName
        ? `Pelanggan: ${data.customerName}`
        : data.items.map((item) => item.itemName).join(', ')),
    amount: Number(data.totalAmount),
    status: data.paymentStatus,
  };
}

export async function fetchTransactionDetail(
  id: string
): Promise<TransactionDetailData> {
  const { data } = await api.get<ApiTransactionDetail>(`/transactions/${id}`);
  return {
    ...data,
    date: data.date.slice(0, 10),
    totalAmount: Number(data.totalAmount),
    items: data.items.map((item) => ({
      ...item,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
    })),
  };
}

/** Daftar transaksi dari API; filter & pagination dikerjakan backend. */
export function useTransactionHistory({
  dateRange,
  categories,
}: TransactionFilters) {
  const startDate = dateRange?.from && format(dateRange.from, 'yyyy-MM-dd');
  const endDate =
    dateRange?.from && format(dateRange.to ?? dateRange.from, 'yyyy-MM-dd');
  const types = categories.includes('all') ? '' : categories.join(',');

  // Ganti filter → kembali ke halaman 1.
  const filterKey = `${startDate}|${endDate}|${types}`;
  const [pagination, setPagination] = useState({ filterKey, page: 1 });
  const page = pagination.filterKey === filterKey ? pagination.page : 1;
  const onPageChange = (nextPage: number) =>
    setPagination({ filterKey, page: nextPage });

  // Naik setiap kali daftar perlu diambil ulang (mis. setelah edit).
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);

  const requestKey = `${filterKey}|${page}|${version}`;
  const [result, setResult] = useState({
    requestKey: '',
    transactions: [] as Transaction[],
    total: 0,
    error: '',
  });

  useEffect(() => {
    // Balasan dari filter lama diabaikan.
    let active = true;
    api
      .get<ApiTransactionList>('/transactions', {
        params: {
          page,
          limit: PAGE_SIZE,
          startDate,
          endDate,
          type: types ? types.split(',') : undefined,
        },
        // BE membaca ?type=a&type=b, bukan type[]=a (default axios).
        paramsSerializer: { indexes: null },
      })
      .then(({ data }) => {
        if (!active) return;
        setResult({
          requestKey,
          transactions: data.data.map(toTransaction),
          total: data.pagination.total,
          error: '',
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setResult({
          requestKey,
          transactions: [],
          total: 0,
          error: err instanceof Error ? err.message : 'Gagal memuat riwayat',
        });
      });

    return () => {
      active = false;
    };
  }, [requestKey, page, startDate, endDate, types]);

  return {
    transactions: result.transactions,
    total: result.total,
    error: result.error,
    isLoading: result.requestKey !== requestKey,
    page,
    pageSize: PAGE_SIZE,
    onPageChange,
    reload,
  };
}
