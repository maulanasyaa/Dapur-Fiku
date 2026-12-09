export interface FreeItemInput {
  itemName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  note?: string;
}

export interface IngredientItemInput {
  ingredientId: string;
  quantity: number;
  unitPrice: number;
  note?: string;
}

export type TransactionSource = 'manual' | 'voice';

interface TransactionBaseInput {
  requestId: string;
  date: string; // YYYY-MM-DD
  category: string;
  description?: string;
  /** Asal input; default manual. */
  source?: TransactionSource;
}

export interface SaleInput extends TransactionBaseInput {
  type: 'penjualan';
  customerName?: string;
  paymentStatus: 'lunas' | 'menunggu';
  items: FreeItemInput[];
}

export interface PurchaseInput extends TransactionBaseInput {
  type: 'pembelian-bahan';
  items: IngredientItemInput[];
}

export interface ExpenseInput extends TransactionBaseInput {
  type: 'pengeluaran';
  items: FreeItemInput[];
}

export type TransactionInput = SaleInput | PurchaseInput | ExpenseInput;

// Omit per anggota union, agar pembeda `type` tidak hilang.
type WithoutRequestId<T> = T extends unknown ? Omit<T, 'requestId'> : never;

export type TransactionUpdateInput = WithoutRequestId<TransactionInput> & {
  updatedAt: string;
};

export interface ListTransactionsQuery {
  page: number;
  limit: number;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  type?: TransactionInput['type'][];
}
