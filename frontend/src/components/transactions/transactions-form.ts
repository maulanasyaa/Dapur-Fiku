// Tipe formulir pencatatan transaksi — selaras dengan ERD.
// Dipakai oleh ManualPanel (dan nanti VoicePanel saat konfirmasi).

import type { PaymentStatus, TransactionType } from '@/types/transaction';

/** Sumber input transaksi. */
export type TransactionSource = 'manual' | 'voice';

/** Satu baris item pada form (belum tersimpan). */
export interface TransactionItemDraft {
  /** key lokal React (bukan domain id) */
  key: string;
  /** hanya untuk pembelian bahan */
  ingredientId?: string;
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
  /** sumber input: manual / voice */
  source: TransactionSource;
  items: TransactionItemDraft[];
}

/** Generator id lokal (key item & requestId) — tidak bergantung `crypto` (acak UUID tidak selalu tersedia di http non-localhost). */
let uidCounter = 0;

export function createUid(): string {
  uidCounter += 1;
  return `item-${Date.now().toString(36)}-${uidCounter}`;
}

export function newTransactionItem(): TransactionItemDraft {
  return {
    key: createUid(),
    itemName: '',
    quantity: '1',
    unit: '',
    unitPrice: '',
  };
}
