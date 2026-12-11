// Shape respons dashboard — mengikuti UI di frontend (dashboardData.ts).
export interface DashboardKpi {
  productsSold: number;
  totalPurchases: number;
  totalHpp: number;
  totalRevenue: number;
  grossProfit: number;
  topProduct: { name: string; units: number };
  profitMargin: number;
}

export interface DaySalesPoint {
  label: string;
  penjualan: number;
  pembelian: number;
}

export interface DayTransactionPoint {
  label: string;
  jumlah: number;
}

export interface TopProduct {
  name: string;
  units: number;
}

export interface CategorySale {
  category: string;
  penjualan: number;
}

export interface DashboardSummary {
  kpi: DashboardKpi;
  dailySales: DaySalesPoint[];
  dailyTransactions: DayTransactionPoint[];
  topProducts: TopProduct[];
  categorySales: CategorySale[];
}
