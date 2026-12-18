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

/** Kategori default per jenis transaksi (dipakai manual & suara). */
export const DEFAULT_CATEGORY: Record<TransactionType, string> = {
  penjualan: 'Penjualan',
  'pembelian-bahan': 'Bahan Baku',
  pengeluaran: 'Pengeluaran',
};

/** Tanggal hari ini menurut zona waktu lokal (bukan UTC). */
export function todayLocalDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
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
  /** Semua barang dalam satu ucapan; field di atas = barang pertama. */
  items?: ExtractItem[];
}

export type ExtractItem = Pick<
  ExtractResult,
  'item_name' | 'quantity' | 'unit' | 'price_idr'
> & {
  /** Tipe per barang (bisa beda dalam satu ucapan campur). */
  transaction_type?: ExtractResult['transaction_type'];
};

/** Pecah hasil AI menjadi satu ExtractResult per barang (jenis transaksi sama). */
export function splitExtractItems(result: ExtractResult): ExtractResult[] {
  const parts = result.items?.length
    ? result.items.map((item) => ({
        transaction_type: item.transaction_type ?? result.transaction_type,
        item_name: item.item_name,
        quantity: item.quantity,
        unit: item.unit,
        price_idr: item.price_idr,
      }))
    : [result];
  // Buang bagian tanpa entitas sama sekali (mis. model mengeluarkan grup kosong).
  return parts.filter(
    (p) =>
      Boolean(p.item_name?.trim()) ||
      p.quantity != null ||
      p.price_idr != null
  );
}

const TYPE_MAP = {
  pembelian: 'pembelian-bahan',
  penjualan: 'penjualan',
  pengeluaran: 'pengeluaran',
} as const;

/**
 * AI mengembalikan price_idr sebagai TOTAL yang diucapkan ("beli gula 2 kg 30 ribu"
 * → 30000), sedangkan form menyimpan harga satuan (subtotal = jumlah × harga satuan).
 * Jadi harga satuan = total / jumlah, dibulatkan 2 desimal (Decimal(12,2) di DB).
 */
export function unitPriceFromTotal(
  totalIdr: number | null | undefined,
  quantity: number | null | undefined
): string {
  if (totalIdr == null) return '';
  if (quantity == null || quantity <= 0) return String(totalIdr);
  return String(Math.round((totalIdr / quantity) * 100) / 100);
}

export function draftFromExtract(result: ExtractResult): TransactionDraft {
  const type = TYPE_MAP[result.transaction_type ?? 'penjualan'] ?? 'penjualan';
  // Jika AI tidak menyebut jumlah (mis. pengeluaran), default 1.
  // Khusus pembelian: biarkan kosong agar pengguna mengisi (butuh satuan).
  const defaultQuantity =
    result.transaction_type === 'pembelian' ? '' : '1';
  const draft: TransactionDraft = {
    type,
    date: todayLocalDate(),
    category: DEFAULT_CATEGORY[type],
    source: 'voice',
    items: [
      {
        key: 'voice-item',
        itemName: result.item_name ?? '',
        quantity: result.quantity != null ? String(result.quantity) : defaultQuantity,
        unit: result.unit ?? '',
        unitPrice: unitPriceFromTotal(result.price_idr, result.quantity),
        note: '',
      },
    ],
  };
  if (type === 'penjualan') {
    draft.paymentStatus = 'lunas';
  }
  return draft;
}
