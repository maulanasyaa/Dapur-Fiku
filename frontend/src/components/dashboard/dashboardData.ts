// Data dashboard — sementara pakai MOCK (belum tersambung API).
// Bentuk mengikuti ERD/PRD (KPI + grafik).

export interface KpiData {
  productsSold: number; // Produk terjual (unit)
  totalPurchases: number; // Total pembelian bahan (Rp)
  totalHpp: number; // Total HPP (Rp)
  topProduct: { name: string; units: number }; // Produk paling laris
  profitMargin: number; // Margin keuntungan (%)
}

export interface KpiDelta {
  text: string;
  trend?: 'up' | 'down' | 'flat';
  tone?: 'positive' | 'negative' | 'neutral';
}

export interface KpiEntry {
  value: string;
  delta?: KpiDelta;
}

export const KPI: KpiData = {
  productsSold: 1284,
  totalPurchases: 18_750_000,
  totalHpp: 12_400_000,
  topProduct: { name: 'Jus Alpukat', units: 342 },
  profitMargin: 34.5,
};

export interface SalesPoint {
  label: string;
  penjualan: number;
  pembelian: number;
}

// Tren penjualan harian (7 hari terakhir)
export const DAILY_SALES: SalesPoint[] = [
  { label: 'Sen', penjualan: 1_250_000, pembelian: 420_000 },
  { label: 'Sel', penjualan: 1_480_000, pembelian: 510_000 },
  { label: 'Rab', penjualan: 1_100_000, pembelian: 380_000 },
  { label: 'Kam', penjualan: 1_720_000, pembelian: 560_000 },
  { label: 'Jum', penjualan: 2_050_000, pembelian: 620_000 },
  { label: 'Sab', penjualan: 2_480_000, pembelian: 700_000 },
  { label: 'Min', penjualan: 2_150_000, pembelian: 480_000 },
];

// Tren jumlah transaksi harian
export const DAILY_TRANSACTIONS: { label: string; jumlah: number }[] = [
  { label: 'Sen', jumlah: 12 },
  { label: 'Sel', jumlah: 15 },
  { label: 'Rab', jumlah: 10 },
  { label: 'Kam', jumlah: 18 },
  { label: 'Jum', jumlah: 22 },
  { label: 'Sab', jumlah: 27 },
  { label: 'Min', jumlah: 24 },
];

export interface TopProduct {
  name: string;
  units: number;
}

// Top 5 produk paling laris
export const TOP_PRODUCTS: TopProduct[] = [
  { name: 'Jus Alpukat', units: 342 },
  { name: 'Kue Kering Nastar', units: 288 },
  { name: 'Jus Mangga', units: 251 },
  { name: 'Hampers Lebaran', units: 197 },
  { name: 'Kue Kering Putri Salju', units: 164 },
];

export interface CategorySale {
  category: string;
  penjualan: number;
}

// Perbandingan penjualan per kategori
export const CATEGORY_SALES: CategorySale[] = [
  { category: 'Jus', penjualan: 6_800_000 },
  { category: 'Kue Kering', penjualan: 5_200_000 },
  { category: 'Hampers', penjualan: 3_900_000 },
];
