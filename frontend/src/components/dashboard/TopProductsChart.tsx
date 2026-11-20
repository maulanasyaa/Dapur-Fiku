import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { TOP_PRODUCTS } from './dashboardData';
import { ChartCard } from './ChartCard';

const CHART_CONFIG = {
  units: {
    label: 'Unit Terjual',
    color: 'var(--chart-3)',
  },
} satisfies ChartConfig;

export function TopProductsChart() {
  return (
    <ChartCard title="Top 5 Produk Paling Laris" subtitle="berdasarkan unit terjual">
      <ChartContainer config={CHART_CONFIG} className="h-64 w-full">
        <BarChart data={TOP_PRODUCTS} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tickLine={false}
            axisLine={false}
            fontSize={12}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="units" fill="var(--color-units)" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
