import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';

import { formatCompactRupiah } from './chartUtils';
import { ChartCard } from './ChartCard';
import type { CategorySale } from '@/types/dashboard';

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)'];

const CHART_CONFIG = {
  penjualan: {
    label: 'Penjualan',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

interface CategoryComparisonChartProps {
  data: CategorySale[];
}

export function CategoryComparisonChart({ data }: CategoryComparisonChartProps) {
  return (
    <ChartCard title="Perbandingan Penjualan" subtitle="per kategori">
      <ChartContainer config={CHART_CONFIG} className="h-64 w-full">
        <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="category" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis
            tickFormatter={(v: number) => formatCompactRupiah(v)}
            tickLine={false}
            axisLine={false}
            width={64}
            fontSize={12}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value) => formatCompactRupiah(Number(value))}
              />
            }
          />
          <Bar dataKey="penjualan" radius={[6, 6, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
