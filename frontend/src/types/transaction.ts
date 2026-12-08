import type { DateRange } from 'react-day-picker';

/* ------------------------------------------------------------------ */
/* Tipe domain transaksi — sumber tunggal (single source of truth).    */
/* Dipakai bersama oleh history, detail, dan halaman transaksi.        */
/* ------------------------------------------------------------------ */

export type TransactionType = 'penjualan' | 'pembelian-bahan' | 'pengeluaran';
export type PaymentStatus = 'lunas' | 'menunggu';

/** Baris transaksi ringkas (untuk daftar/table). */
export interface Transaction {
  id: string;
  date: string;
  /** Jam transaksi diambil dari sini; `date` hanya tanggal. */
  createdAt: string;
  type: TransactionType;
  description: string;
  amount: number;
  /** null jika bukan penjualan */
  status: PaymentStatus | null;
}

/** Satu item dalam sebuah transaksi. */
export interface TransactionItem {
  id: string;
  transactionId: string;
  ingredientId: string | null;
  itemName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

/** Data detail transaksi (untuk dialog/modal). */
export interface TransactionDetailData {
  id: string;
  userId: string;
  type: TransactionType;
  /** DATE, mis. "2026-11-12" (tanpa jam) */
  date: string;
  category: string;
  description: string | null;
  customerName: string | null;
  paymentStatus: PaymentStatus | null;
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

/** Filter untuk query riwayat transaksi. */
export interface TransactionFilters {
  dateRange?: DateRange;
  categories: string[];
}

/** State pagination. */
export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

/** Aksi yang bisa dipicu dari baris transaksi. */
export interface TransactionActions {
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
  onSelect?: (transaction: Transaction) => void;
}

/* ------------------------------------------------------------------ */
/* Tipe mentah (raw) dari API/database — snake_case.                  */
/* Dipakai saat menerima payload dari backend sebelum dikonversi.      */
/* ------------------------------------------------------------------ */

export interface TransactionItemRow {
  id: string;
  transaction_id: string;
  ingredient_id: string;
  item_name: string;
  quantity: number | string; // NUMERIC bisa datang sebagai string
  unit: string;
  unit_price: number | string;
}

export interface TransactionRow {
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

/** Props komponen detail transaksi (digunakan lintas komponen detail). */
export interface TransactionDetailProps {
  transaction: TransactionDetailData;
  onEdit?: (transaction: TransactionDetailData) => void;
  onDelete?: (transaction: TransactionDetailData) => void;
  /** Tombol Edit & Hapus selalu tampil; set false untuk menyembunyikan. */
  showActions?: boolean;
}

export interface TransactionDetailDialogProps extends Pick<
  TransactionDetailProps,
  'onEdit' | 'onDelete' | 'showActions'
> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null saat data belum tersedia */
  transaction: TransactionDetailData | null;
  isLoading?: boolean;
}
