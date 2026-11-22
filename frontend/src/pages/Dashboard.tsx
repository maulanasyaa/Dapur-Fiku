// src/pages/Dashboard.tsx
// Mobile-first: KPI + grafik. Stack satu kolom di mobile, grid di layar besar.
import { Package, ShoppingBag, TrendingUp, Wallet } from 'lucide-react';

import { CategoryComparisonChart } from '@/components/dashboard/CategoryComparisonChart';
import { ChartCard } from '@/components/dashboard/ChartCard';
import { KPI, type KpiData, type KpiEntry } from '@/components/dashboard/dashboardData';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { SalesTrendChart } from '@/components/dashboard/SalesTrendChart';
import { TopProductsChart } from '@/components/dashboard/TopProductsChart';
import { TransactionTrendChart } from '@/components/dashboard/TransactionTrendChart';
import AppSidebar from '@/components/sidebar/AppSidebar';
import { getActiveCurrency, useAppPreferences } from '@/providers/app-preferences';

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
    maximumFractionDigits: currency === 'JPY' ? 0 : 0,
  }).format(value);
};

/**
 * KPI disusun sebagai daftar agar rapi & mudah dirawat.
 * Delta memakai semantik warna: kenaikan biaya (belanja/HPP) ditandai netral,
 * karena naik bukan selalu "baik".
 */
function buildKpiEntries(kpi: KpiData): KpiEntry[] {
  return [
    {
      value: kpi.productsSold.toLocaleString('id-ID'),
      delta: { text: '+8,2% vs minggu lalu', trend: 'up', tone: 'positive' },
    },
    {
      value: formatRupiah(kpi.totalPurchases),
      delta: { text: '+5,1% vs minggu lalu', trend: 'up', tone: 'neutral' },
    },
    {
      value: formatRupiah(kpi.totalHpp),
      delta: { text: '+4,5% vs minggu lalu', trend: 'up', tone: 'neutral' },
    },
    {
      value: kpi.topProduct.name,
      delta: { text: `${kpi.topProduct.units} unit terjual`, trend: 'up', tone: 'positive' },
    },
    {
      value: `${kpi.profitMargin}%`,
      delta: { text: '-1,2pp vs minggu lalu', trend: 'down', tone: 'negative' },
    },
  ];
}

export default function Dashboard() {
  // Subscribe ke preferensi agar format uang re-render saat berubah.
  useAppPreferences();
  const kpis = buildKpiEntries(KPI);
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
          <h1 className="font-heading text-3xl font-semibold lg:text-5xl">
            Dashboard
          </h1>
          <p className="mt-1 text-muted-foreground">
            Ringkasan performa usaha Anda
          </p>
        </header>

        {/* KPI */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {kpis.map((entry, i) => (
            <KpiCard
              key={cards[i].label}
              label={cards[i].label}
              value={entry.value}
              icon={cards[i].icon}
              iconClassName={cards[i].iconClassName}
              delta={entry.delta}
            />
          ))}
        </div>

        {/* Grafik */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SalesTrendChart />
          <TransactionTrendChart />
          <TopProductsChart />
          <CategoryComparisonChart />
        </div>

        {/* Catatan data placeholder */}
        <ChartCard title="Catatan" className="mt-6">
          <p className="text-sm text-muted-foreground">
            Data di halaman ini masih contoh (mock) sampai tersambung ke API
            backend. Angka akan mengikuti riwayat transaksi yang tersimpan.
          </p>
        </ChartCard>
      </div>
    </AppSidebar>
  );
}
