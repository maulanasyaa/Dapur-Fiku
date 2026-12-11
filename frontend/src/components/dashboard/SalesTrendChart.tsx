import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from 'recharts';

import { formatCompactRupiah } from './chartUtils';
import { ChartCard } from './ChartCard';
import type { DaySalesPoint } from '@/types/dashboard';

const CHART_CONFIG = {
  penjualan: {
    label: 'Penjualan',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

interface SalesTrendChartProps {
  data: DaySalesPoint[];
  subtitle?: string;
}

export function SalesTrendChart({ data, subtitle }: SalesTrendChartProps) {
  return (
    <ChartCard title="Tren Penjualan" subtitle={subtitle ?? 'Semua periode'}>
      <ChartContainer config={CHART_CONFIG} className="h-56 w-full">
        <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="saleFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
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
          <Area
            type="monotone"
            dataKey="penjualan"
            stroke="var(--color-penjualan)"
            strokeWidth={2}
            fill="url(#saleFill)"
          />
        </AreaChart>
      </ChartContainer>
    </ChartCard>
  );
}
