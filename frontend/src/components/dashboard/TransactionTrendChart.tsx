import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { chartThemeColor } from './chartUtils';
import { ChartCard } from './ChartCard';
import type { DayTransactionPoint } from '@/types/dashboard';

const CHART_CONFIG = {
  jumlah: {
    label: 'Jumlah Transaksi',
    theme: chartThemeColor(2),
  },
} satisfies ChartConfig;

interface TransactionTrendChartProps {
  data: DayTransactionPoint[];
  subtitle?: string;
}

export function TransactionTrendChart({ data, subtitle }: TransactionTrendChartProps) {
  const cardSubtitle = subtitle ?? 'Semua periode';

  if (data.length === 0) {
    return (
      <ChartCard title="Tren Jumlah Transaksi" subtitle={cardSubtitle}>
        <p className="py-16 text-center text-sm text-muted-foreground">
          Belum ada data transaksi pada periode ini.
        </p>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="Tren Jumlah Transaksi" subtitle={cardSubtitle}>
      <ChartContainer config={CHART_CONFIG} className="h-56 w-full">
        <BarChart
          data={data}
          margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
          accessibilityLayer
          title="Tren Jumlah Transaksi"
          desc={`Grafik batang jumlah transaksi, ${cardSubtitle}.`}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} fontSize={12} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="jumlah" fill="var(--color-jumlah)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
