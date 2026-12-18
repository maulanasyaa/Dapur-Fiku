import {
  LayoutGrid,
  Package,
  Receipt,
  ShoppingCart,
  type LucideIcon,
} from 'lucide-react';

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
  'grid grid-cols-[minmax(7.5rem,1.4fr)_minmax(4rem,0.65fr)_minmax(6rem,1fr)_minmax(6rem,1fr)] items-center gap-2 lg:gap-3';

/** Konfigurasi filter kategori — satu sumber dengan TYPE_CONFIG. */
export const CATEGORY_FILTERS = [
  {
    value: 'all',
    label: 'Semua Kategori',
    icon: LayoutGrid,
    className: 'bg-muted text-foreground hover:bg-muted/70',
  },
  ...(
    ['penjualan', 'pembelian-bahan', 'pengeluaran'] as TransactionType[]
  ).map((value) => ({
    value,
    label: TYPE_CONFIG[value].label,
    icon: TYPE_CONFIG[value].icon,
    className: TYPE_CONFIG[value].badge,
  })),
];

export const CATEGORY_LABELS: Record<string, string> = {
  penjualan: TYPE_CONFIG.penjualan.label,
  'pembelian-bahan': TYPE_CONFIG['pembelian-bahan'].label,
  pengeluaran: TYPE_CONFIG.pengeluaran.label,
};

export function getCategoryLabel(category: string) {
  return (
    CATEGORY_LABELS[category] ??
    category.replace(/-/g, ' ').replace(/^./, (char) => char.toUpperCase())
  );
}

export function getTypeConfig(type: string) {
  return TYPE_CONFIG[type as TransactionType];
}
