// Tipe formulir pencatatan transaksi — selaras dengan ERD.
// Dipakai oleh ManualPanel (dan nanti VoicePanel saat konfirmasi).

import type { PaymentStatus, TransactionType } from '@/types/transaction';

/** Satu baris item pada form (belum tersimpan). */
export interface TransactionItemDraft {
  /** key lokal React (bukan domain id) */
  key: string;
  itemName: string;
  quantity: string;
  unit: string;
  unitPrice: string;
}

/** Header + items transaksi, sesuai bentuk yang akan dikirim ke API */
export interface TransactionDraft {
  type: TransactionType;
  date: string; // YYYY-MM-DD
  category: string;
  description?: string;
  /** hanya relevan untuk penjualan */
  customerName?: string;
  paymentStatus?: PaymentStatus;
  items: TransactionItemDraft[];
}

export function newTransactionItem(): TransactionItemDraft {
  return {
    key: crypto.randomUUID(),
    itemName: '',
    quantity: '1',
    unit: '',
    unitPrice: '',
  };
}
