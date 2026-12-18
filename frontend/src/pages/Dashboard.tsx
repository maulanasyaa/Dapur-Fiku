// src/pages/Dashboard.tsx
// Mobile-first: KPI + grafik. Stack satu kolom di mobile, grid di layar besar.
import {
  AlertTriangle,
  BadgeDollarSign,
  ChevronDown,
  Package,
  PiggyBank,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { CategoryComparisonChart } from '@/components/dashboard/CategoryComparisonChart';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { SalesTrendChart } from '@/components/dashboard/SalesTrendChart';
import { TopProductsChart } from '@/components/dashboard/TopProductsChart';
import { TransactionTrendChart } from '@/components/dashboard/TransactionTrendChart';
import AppSidebar from '@/components/sidebar/AppSidebar';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDashboard } from '@/hooks/useDashboard';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';
import {
  useAppPreferences,
  type CurrencyCode,
} from '@/providers/app-preferences';
import type { DashboardKpi, DashboardSummary } from '@/types/dashboard';

type Period = '7d' | '30d' | 'all';

const PERIODS: Record<Period, { label: string; days?: number }> = {
  '7d': { label: '7 hari terakhir', days: 7 },
  '30d': { label: '30 hari terakhir', days: 30 },
  all: { label: 'Semua periode' },
};

const CURRENCY_LOCALE: Record<CurrencyCode, string> = {
  IDR: 'id-ID',
  USD: 'en-US',
  MYR: 'ms-MY',
  SGD: 'en-SG',
  JPY: 'ja-JP',
};

const localeFor = (currency: CurrencyCode) =>
  CURRENCY_LOCALE[currency] ?? 'id-ID';

const formatCurrency = (value: number, currency: CurrencyCode) =>
  new Intl.NumberFormat(localeFor(currency), {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);

const formatCount = (value: number, currency: CurrencyCode) =>
  new Intl.NumberFormat(localeFor(currency)).format(value);

const formatPercent = (value: number, currency: CurrencyCode) =>
  `${new Intl.NumberFormat(localeFor(currency), {
    maximumFractionDigits: 1,
  }).format(value)}%`;

interface KpiEntry {
  value: string;
}

function buildKpiEntries(kpi: DashboardKpi, currency: CurrencyCode): KpiEntry[] {
  return [
    { value: formatCurrency(kpi.totalRevenue, currency) },
    { value: formatCurrency(kpi.totalHpp, currency) },
    { value: formatCurrency(kpi.grossProfit, currency) },
    { value: formatCount(kpi.productsSold, currency) },
    { value: formatPercent(kpi.profitMargin, currency) },
    { value: formatCurrency(kpi.totalPurchases, currency) },
  ];
}

function isDashboardEmpty(data: DashboardSummary): boolean {
  return (
    data.dailySales.length === 0 &&
    data.dailyTransactions.length === 0 &&
    data.topProducts.length === 0 &&
    data.categorySales.length === 0
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <span className="sr-only">Memuat dashboard…</span>

      {/* KPI */}
      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
        aria-hidden="true"
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col gap-2.5 rounded-2xl border bg-card p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-[19px] w-28 rounded bg-muted motion-safe:animate-pulse" />
              <div className="size-9 shrink-0 rounded-full bg-muted motion-safe:animate-pulse" />
            </div>
            <div className="h-[37px] w-32 rounded bg-muted motion-safe:animate-pulse" />
          </div>
        ))}
      </div>

      {/* Grafik */}
      <div
        className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2"
        aria-hidden="true"
      >
        {[56, 56, 64, 64].map((height, i) => (
          <Card key={i} className="gap-0 py-0">
            <CardHeader className="px-4 pt-4 pb-2">
              <div className="h-[25px] w-40 rounded bg-muted motion-safe:animate-pulse" />
              <div className="h-5 w-28 rounded bg-muted motion-safe:animate-pulse" />
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div
                className={cn(
                  'w-full rounded-xl bg-muted motion-safe:animate-pulse',
                  height === 56 ? 'h-56' : 'h-64'
                )}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function DashboardError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Card role="alert" className="mt-4 py-0 sm:mt-6">
      <CardContent className="flex flex-col items-center gap-3 p-6 text-center sm:p-8">
        <span className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-heading text-xl font-semibold">
            Gagal memuat dashboard
          </h2>
          <p className="mt-1 max-w-sm text-sm text-foreground/70">{message}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="mt-1 min-h-11 px-4"
          onClick={onRetry}
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Coba lagi
        </Button>
      </CardContent>
    </Card>
  );
}

function DashboardEmpty() {
  return (
    <Card className="mt-4 py-0 sm:mt-6">
      <CardContent className="flex flex-col items-center gap-3 p-6 text-center sm:p-8">
        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ReceiptText className="size-6" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-heading text-xl font-semibold">
            Belum ada data
          </h2>
          <p className="mt-1 max-w-sm text-sm text-foreground/70">
            Belum ada transaksi pada periode ini. Catat penjualan atau pembelian
            bahan agar ringkasan usaha Anda muncul di sini.
          </p>
        </div>
        <Link
          to="/transactions"
          className={cn(
            buttonVariants({ variant: 'default', size: 'lg' }),
            'mt-1 min-h-11 px-4'
          )}
        >
          Catat transaksi
        </Link>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  useDocumentTitle('Dashboard — Dapur Fiku');

  // Subscribe ke preferensi agar format uang re-render saat berubah.
  const { currency } = useAppPreferences();

  const [period, setPeriod] = useState<Period>('all');
  const days = PERIODS[period].days;
  const periodLabel = PERIODS[period].label;

  const { data, loading, error, retry } = useDashboard(days);
  const isEmpty = data ? isDashboardEmpty(data) : false;
  const kpis = data ? buildKpiEntries(data.kpi, currency) : [];

  const cards = [
    { icon: BadgeDollarSign, iconClassName: 'bg-success/15 text-success', label: 'Total Penjualan' },
    { icon: Package, iconClassName: 'bg-warning/15 text-warning-foreground dark:text-warning', label: 'Total HPP' },
    { icon: PiggyBank, iconClassName: 'bg-info/15 text-info', label: 'Laba Kotor' },
    { icon: ShoppingBag, iconClassName: 'bg-success/15 text-success', label: 'Produk Terjual' },
    { icon: TrendingUp, iconClassName: 'bg-success/15 text-success', label: 'Margin Keuntungan' },
    { icon: Wallet, iconClassName: 'bg-info/15 text-info', label: 'Total Pembelian Bahan' },
  ];

  return (
    <AppSidebar>
      <div className="mx-auto w-full max-w-md px-4 pt-4 pb-36 sm:max-w-xl lg:max-w-6xl lg:px-8 lg:pt-8 lg:pb-36">
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3 lg:mb-6">
          <div>
            <h1 className="font-heading text-3xl font-semibold lg:text-5xl">Dashboard</h1>
            <p className="mt-1 text-foreground/70">Ringkasan performa usaha Anda</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex min-h-11 items-center gap-2 rounded-full border bg-card px-4 text-sm font-medium shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {periodLabel}
              <ChevronDown className="size-4 text-foreground/60" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[10rem]">
              {(Object.keys(PERIODS) as Period[]).map((key) => (
                <DropdownMenuItem
                  key={key}
                  onClick={() => setPeriod(key)}
                  className="min-h-11 px-3"
                >
                  {PERIODS[key].label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {loading && <DashboardSkeleton />}

        {!loading && error && (
          <DashboardError message={error} onRetry={retry} />
        )}

        {!loading && !error && data && isEmpty && <DashboardEmpty />}

        {!loading && !error && data && !isEmpty && (
          <>
            {/* KPI */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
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
            <div className="mt-4 grid grid-cols-1 gap-3 sm:gap-4 lg:mt-6 lg:grid-cols-2">
              <SalesTrendChart data={data.dailySales} subtitle={periodLabel} />
              <TransactionTrendChart data={data.dailyTransactions} subtitle={periodLabel} />
              <TopProductsChart
                data={data.topProducts}
                subtitle={`${periodLabel} · berdasarkan unit terjual`}
              />
              <CategoryComparisonChart
                data={data.categorySales}
                subtitle={`${periodLabel} · per kategori`}
              />
            </div>
          </>
        )}
      </div>
    </AppSidebar>
  );
}
