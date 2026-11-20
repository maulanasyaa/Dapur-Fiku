import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { DAILY_TRANSACTIONS } from './dashboardData';
import { ChartCard } from './ChartCard';

const CHART_CONFIG = {
  jumlah: {
    label: 'Jumlah Transaksi',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

export function TransactionTrendChart() {
  return (
    <ChartCard title="Tren Jumlah Transaksi" subtitle="7 hari terakhir">
      <ChartContainer config={CHART_CONFIG} className="h-56 w-full">
        <BarChart data={DAILY_TRANSACTIONS} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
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
