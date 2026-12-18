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
import { useId } from 'react';

import { chartThemeColor, formatCompactCurrency } from './chartUtils';
import { ChartCard } from './ChartCard';
import { useAppPreferences } from '@/providers/app-preferences';
import type { DaySalesPoint } from '@/types/dashboard';

const CHART_CONFIG = {
  penjualan: {
    label: 'Penjualan',
    theme: chartThemeColor(1),
  },
} satisfies ChartConfig;

interface SalesTrendChartProps {
  data: DaySalesPoint[];
  subtitle?: string;
}

export function SalesTrendChart({ data, subtitle }: SalesTrendChartProps) {
  const { currency } = useAppPreferences();
  const gradientId = `saleFill-${useId().replace(/:/g, '')}`;
  const cardSubtitle = subtitle ?? 'Semua periode';

  if (data.length === 0) {
    return (
      <ChartCard title="Tren Penjualan" subtitle={cardSubtitle}>
        <p className="py-16 text-center text-sm text-muted-foreground">
          Belum ada data penjualan pada periode ini.
        </p>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="Tren Penjualan" subtitle={cardSubtitle}>
      <ChartContainer config={CHART_CONFIG} className="h-56 w-full">
        <AreaChart
          data={data}
          margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
          accessibilityLayer
          title="Tren Penjualan"
          desc={`Grafik area tren penjualan, ${cardSubtitle}.`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-penjualan)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--color-penjualan)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis
            tickFormatter={(v: number) => formatCompactCurrency(v, currency)}
            tickLine={false}
            axisLine={false}
            width={68}
            fontSize={12}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value) => formatCompactCurrency(Number(value), currency)}
              />
            }
          />
          <Area
            type="monotone"
            dataKey="penjualan"
            stroke="var(--color-penjualan)"
            strokeWidth={2}
            fill={`url(#${gradientId})`}
          />
        </AreaChart>
      </ChartContainer>
    </ChartCard>
  );
}
