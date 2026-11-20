import { Package, Receipt, ShoppingCart, type LucideIcon } from 'lucide-react';

import type { PaymentStatus, TransactionType } from '@/types/transaction';

export const SUCCESS_STYLE =
  'bg-success/15 text-[oklch(0.42_0.12_149)] dark:text-success';
export const WARNING_STYLE =
  'bg-warning/20 text-[oklch(0.45_0.1_60)] dark:text-warning';

export interface TypeConfig {
  label: string;
  icon: LucideIcon;
  sign: '+' | '-';
  badge: string;
  amount: string;
}

export const TYPE_CONFIG: Record<TransactionType, TypeConfig> = {
  penjualan: {
    label: 'Penjualan',
    icon: ShoppingCart,
    sign: '+',
    badge: SUCCESS_STYLE,
    amount: 'text-[oklch(0.45_0.13_149)] dark:text-success',
  },
  'pembelian-bahan': {
    label: 'Pembelian Bahan',
    icon: Package,
    sign: '-',
    badge: WARNING_STYLE,
    amount: 'text-expense',
  },
  pengeluaran: {
    label: 'Pengeluaran',
    icon: Receipt,
    sign: '-',
    badge: 'bg-expense/12 text-expense',
    amount: 'text-expense',
  },
};

export const STATUS_CONFIG: Record<
  PaymentStatus,
  { label: string; badge: string }
> = {
  lunas: { label: 'Lunas', badge: SUCCESS_STYLE },
  menunggu: { label: 'Menunggu', badge: WARNING_STYLE },
};

// Kolom tabel item: sempit di mobile, lebih lega di layar besar.
export const ITEM_GRID =
  'grid grid-cols-[minmax(0,1fr)_3.25rem_4rem_4.5rem] items-center gap-x-2 lg:grid-cols-[minmax(0,1fr)_6rem_8rem_8rem] lg:gap-x-4';
