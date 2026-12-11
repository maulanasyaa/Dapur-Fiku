// src/pages/Dashboard.tsx
// Mobile-first: KPI + grafik. Stack satu kolom di mobile, grid di layar besar.
import { BadgeDollarSign, Package, PiggyBank, ShoppingBag, TrendingUp, Wallet } from 'lucide-react';
import { useState } from 'react';

import { CategoryComparisonChart } from '@/components/dashboard/CategoryComparisonChart';
import { ChartCard } from '@/components/dashboard/ChartCard';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { SalesTrendChart } from '@/components/dashboard/SalesTrendChart';
import { TopProductsChart } from '@/components/dashboard/TopProductsChart';
import { TransactionTrendChart } from '@/components/dashboard/TransactionTrendChart';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import AppSidebar from '@/components/sidebar/AppSidebar';
import { useDashboard } from '@/hooks/useDashboard';
import { getActiveCurrency, useAppPreferences } from '@/providers/app-preferences';
import type { DashboardKpi } from '@/types/dashboard';

type Period = '7d' | '30d' | 'all';

const PERIODS: Record<Period, { label: string; days?: number }> = {
  '7d': { label: '7 hari terakhir', days: 7 },
  '30d': { label: '30 hari terakhir', days: 30 },
  all: { label: 'Semua periode' },
};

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
    { value: formatRupiah(kpi.totalRevenue) },
    { value: formatRupiah(kpi.totalHpp) },
    { value: formatRupiah(kpi.grossProfit) },
    { value: kpi.productsSold.toLocaleString('id-ID') },
    { value: `${kpi.profitMargin}%` },
    { value: formatRupiah(kpi.totalPurchases) },
  ];
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      {/* KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex h-[120px] animate-pulse flex-col justify-between rounded-2xl border bg-card p-4"
          >
            <div className="size-10 rounded-full bg-muted" />
            <div className="space-y-2">
              <div className="h-3.5 w-24 rounded bg-muted" />
              <div className="h-6 w-32 rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>

      {/* Grafik */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse rounded-2xl border bg-card p-5"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="h-5 w-36 rounded bg-muted" />
              <div className="size-9 rounded-xl bg-muted" />
            </div>
            <div className="mt-6 h-44 w-full rounded-xl bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  // Subscribe ke preferensi agar format uang re-render saat berubah.
  useAppPreferences();

  const [period, setPeriod] = useState<Period>('all');
  const days = PERIODS[period].days;
  const periodLabel = PERIODS[period].label;

  const { data, loading, error } = useDashboard(days);
  const kpis = data ? buildKpiEntries(data.kpi) : [];

  const cards = [
    { icon: BadgeDollarSign, iconClassName: 'bg-success/15 text-success', label: 'Total Penjualan' },
    { icon: Package, iconClassName: 'bg-warning/15 text-warning', label: 'Total HPP' },
    { icon: PiggyBank, iconClassName: 'bg-info/15 text-info', label: 'Laba Kotor' },
    { icon: ShoppingBag, iconClassName: 'bg-success/15 text-success', label: 'Produk Terjual' },
    { icon: TrendingUp, iconClassName: 'bg-success/15 text-success', label: 'Margin Keuntungan' },
    { icon: Wallet, iconClassName: 'bg-info/15 text-info', label: 'Total Pembelian Bahan' },
  ];

  return (
    <AppSidebar>
      <div className="mx-auto w-full max-w-md px-4 py-4 sm:max-w-xl lg:max-w-6xl lg:px-8 lg:py-8">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-3 lg:mb-8">
          <div>
            <h1 className="font-heading text-3xl font-semibold lg:text-5xl">Dashboard</h1>
            <p className="mt-1 text-muted-foreground">Ringkasan performa usaha Anda</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent">
              {periodLabel}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(Object.keys(PERIODS) as Period[]).map((key) => (
                <DropdownMenuItem key={key} onClick={() => setPeriod(key)}>
                  {PERIODS[key].label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
              <SalesTrendChart data={data.dailySales} subtitle={periodLabel} />
              <TransactionTrendChart data={data.dailyTransactions} subtitle={periodLabel} />
              <TopProductsChart data={data.topProducts} />
              <CategoryComparisonChart data={data.categorySales} />
            </div>
          </>
        )}
      </div>
    </AppSidebar>
  );
}
