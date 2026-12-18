import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';

import { chartThemeColor, formatCompactCurrency } from './chartUtils';
import { ChartCard } from './ChartCard';
import { useAppPreferences } from '@/providers/app-preferences';
import type { CategorySale } from '@/types/dashboard';

const CATEGORY_KEYS = ['kategori1', 'kategori2', 'kategori3', 'kategori4', 'kategori5'] as const;

const CHART_CONFIG = {
  penjualan: {
    label: 'Penjualan',
    theme: chartThemeColor(1),
  },
  kategori1: { label: 'Kategori 1', theme: chartThemeColor(1) },
  kategori2: { label: 'Kategori 2', theme: chartThemeColor(2) },
  kategori3: { label: 'Kategori 3', theme: chartThemeColor(3) },
  kategori4: { label: 'Kategori 4', theme: chartThemeColor(4) },
  kategori5: { label: 'Kategori 5', theme: chartThemeColor(5) },
} satisfies ChartConfig;

const truncateCategory = (name: string) =>
  name.length > 16 ? `${name.slice(0, 15)}…` : name;

interface AxisTickProps {
  x?: number;
  y?: number;
  payload?: { value?: string | number };
}

// Render satu <text> agar Recharts tidak memecah nama kategori menjadi 2 baris.
function CategoryTick({ x = 0, y = 0, payload }: AxisTickProps) {
  return (
    <text
      x={x}
      y={y}
      dy="0.32em"
      textAnchor="end"
      fontSize={12}
      className="recharts-cartesian-axis-tick-value fill-muted-foreground"
    >
      {truncateCategory(String(payload?.value ?? ''))}
    </text>
  );
}

interface CategoryComparisonChartProps {
  data: CategorySale[];
  subtitle?: string;
}

export function CategoryComparisonChart({ data, subtitle }: CategoryComparisonChartProps) {
  const { currency } = useAppPreferences();
  const cardSubtitle = subtitle ?? 'Semua periode · per kategori';

  if (data.length === 0) {
    return (
      <ChartCard title="Perbandingan Penjualan" subtitle={cardSubtitle}>
        <p className="py-16 text-center text-sm text-muted-foreground">
          Belum ada penjualan per kategori pada periode ini.
        </p>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="Perbandingan Penjualan" subtitle={cardSubtitle}>
      <ChartContainer config={CHART_CONFIG} className="h-64 w-full">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
          accessibilityLayer
          title="Perbandingan Penjualan per Kategori"
          desc={`Grafik batang perbandingan penjualan ${data.length} kategori, ${cardSubtitle}.`}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(v: number) => formatCompactCurrency(v, currency)}
            tickLine={false}
            axisLine={false}
            fontSize={12}
          />
          <YAxis
            type="category"
            dataKey="category"
            width={118}
            tickLine={false}
            axisLine={false}
            fontSize={12}
            tick={<CategoryTick />}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value) => formatCompactCurrency(Number(value), currency)}
              />
            }
          />
          <Bar dataKey="penjualan" radius={[0, 6, 6, 0]}>
            {data.map((entry, i) => (
              <Cell
                key={entry.category}
                fill={`var(--color-${CATEGORY_KEYS[i % CATEGORY_KEYS.length]})`}
              />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
