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
  /** keterangan opsional */
  note: string;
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
    note: '',
  };
}

/** Item dalam sesi suara: membawa jenis transaksinya sendiri. */
export interface VoiceCartItem extends TransactionItemDraft {
  type: TransactionType;
  /** nama pelanggan, khusus penjualan */
  customerName?: string;
}

/* ------------------------------------------------------------------ */
/* Pemetaan hasil AI (suara) → draf transaksi.                        */
/* ------------------------------------------------------------------ */

export interface ExtractResult {
  transaction_type?: 'pembelian' | 'penjualan' | 'pengeluaran' | null;
  item_name?: string | null;
  quantity?: number | null;
  unit?: string | null;
  price_idr?: number | null;
}

const TYPE_MAP = {
  pembelian: 'pembelian-bahan',
  penjualan: 'penjualan',
  pengeluaran: 'pengeluaran',
} as const;

export function draftFromExtract(result: ExtractResult): TransactionDraft {
  const type = TYPE_MAP[result.transaction_type ?? 'penjualan'] ?? 'penjualan';
  // Jika AI tidak menyebut jumlah (mis. pengeluaran), default 1.
  // Khusus pembelian: biarkan kosong agar pengguna mengisi (butuh satuan).
  const defaultQuantity =
    result.transaction_type === 'pembelian' ? '' : '1';
  const draft: TransactionDraft = {
    type,
    date: new Date().toISOString().slice(0, 10),
    category: '',
    source: 'voice',
    items: [
      {
        key: 'voice-item',
        itemName: result.item_name ?? '',
        quantity: result.quantity != null ? String(result.quantity) : defaultQuantity,
        unit: result.unit ?? '',
        unitPrice: result.price_idr != null ? String(result.price_idr) : '',
        note: '',
      },
    ],
  };
  if (type === 'penjualan') {
    draft.paymentStatus = 'lunas';
  }
  return draft;
}
