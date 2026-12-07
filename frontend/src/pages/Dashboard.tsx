// src/pages/Dashboard.tsx
// Mobile-first: KPI + grafik. Stack satu kolom di mobile, grid di layar besar.
import { Package, ShoppingBag, TrendingUp, Wallet } from 'lucide-react';

import { CategoryComparisonChart } from '@/components/dashboard/CategoryComparisonChart';
import { ChartCard } from '@/components/dashboard/ChartCard';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { SalesTrendChart } from '@/components/dashboard/SalesTrendChart';
import { TopProductsChart } from '@/components/dashboard/TopProductsChart';
import { TransactionTrendChart } from '@/components/dashboard/TransactionTrendChart';
import AppSidebar from '@/components/sidebar/AppSidebar';
import { useDashboard } from '@/hooks/useDashboard';
import { getActiveCurrency, useAppPreferences } from '@/providers/app-preferences';
import type { DashboardKpi } from '@/types/dashboard';

const CURRENCY_LOCALE: Record<string, string> = {
  IDR: 'id-ID',
  USD: 'en-US',
  MYR: 'ms-MY',
  SGD: 'en-SG',
  JPY: 'ja-JP',
};

const formatRupiah = (value: number) => {
  const currency = getActiveCurrency();
  const locale = CURRENCY_LOCALE[currency] ?? 'id-ID';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
};

interface KpiEntry {
  value: string;
}

function buildKpiEntries(kpi: DashboardKpi): KpiEntry[] {
  return [
    { value: kpi.productsSold.toLocaleString('id-ID') },
    { value: formatRupiah(kpi.totalPurchases) },
    { value: formatRupiah(kpi.totalHpp) },
    { value: kpi.topProduct.name },
    { value: `${kpi.profitMargin}%` },
  ];
}

function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-[120px] animate-pulse rounded-2xl bg-muted" />
      ))}
    </div>
  );
}

export default function Dashboard() {
  // Subscribe ke preferensi agar format uang re-render saat berubah.
  useAppPreferences();

  const { data, loading, error } = useDashboard();
  const kpis = data ? buildKpiEntries(data.kpi) : [];

  const cards = [
    { icon: ShoppingBag, iconClassName: 'bg-success/15 text-success', label: 'Produk Terjual' },
    { icon: Wallet, iconClassName: 'bg-info/15 text-info', label: 'Total Pembelian Bahan' },
    { icon: Package, iconClassName: 'bg-warning/15 text-warning', label: 'Total HPP' },
    { icon: TrendingUp, iconClassName: 'bg-primary/10 text-primary', label: 'Produk Paling Laris' },
    { icon: TrendingUp, iconClassName: 'bg-success/15 text-success', label: 'Margin Keuntungan' },
  ];

  return (
    <AppSidebar>
      <div className="mx-auto w-full max-w-md px-4 py-4 sm:max-w-xl lg:max-w-6xl lg:px-8 lg:py-8">
        <header className="mb-6 lg:mb-8">
          <h1 className="font-heading text-3xl font-semibold lg:text-5xl">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">Ringkasan performa usaha Anda</p>
        </header>

        {loading && <DashboardSkeleton />}

        {error && !loading && (
          <ChartCard title="Gagal memuat dashboard" className="mt-6">
            <p className="text-sm text-muted-foreground">{error}</p>
          </ChartCard>
        )}

        {data && !loading && (
          <>
            {/* KPI */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {kpis.map((entry, i) => (
                <KpiCard
                  key={cards[i].label}
                  label={cards[i].label}
                  value={entry.value}
                  icon={cards[i].icon}
                  iconClassName={cards[i].iconClassName}
                />
              ))}
            </div>

            {/* Grafik */}
            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <SalesTrendChart data={data.dailySales} />
              <TransactionTrendChart data={data.dailyTransactions} />
              <TopProductsChart data={data.topProducts} />
              <CategoryComparisonChart data={data.categorySales} />
            </div>
          </>
        )}
      </div>
    </AppSidebar>
  );
}
