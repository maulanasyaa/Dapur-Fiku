import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { chartThemeColor } from './chartUtils';
import { ChartCard } from './ChartCard';
import type { TopProduct } from '@/types/dashboard';

const CHART_CONFIG = {
  units: {
    label: 'Unit Terjual',
    theme: chartThemeColor(3),
  },
} satisfies ChartConfig;

const truncateName = (name: string) =>
  name.length > 15 ? `${name.slice(0, 14)}…` : name;

interface AxisTickProps {
  x?: number;
  y?: number;
  payload?: { value?: string | number };
}

// Render satu <text> agar Recharts tidak memecah nama panjang menjadi 2 baris.
function ProductTick({ x = 0, y = 0, payload }: AxisTickProps) {
  return (
    <text
      x={x}
      y={y}
      dy="0.32em"
      textAnchor="end"
      fontSize={12}
      className="recharts-cartesian-axis-tick-value fill-muted-foreground"
    >
      {truncateName(String(payload?.value ?? ''))}
    </text>
  );
}

interface TopProductsChartProps {
  data: TopProduct[];
  subtitle?: string;
}

export function TopProductsChart({ data, subtitle }: TopProductsChartProps) {
  const cardSubtitle = subtitle ?? 'Semua periode · berdasarkan unit terjual';

  if (data.length === 0) {
    return (
      <ChartCard title="Top 5 Produk Paling Laris" subtitle={cardSubtitle}>
        <p className="py-16 text-center text-sm text-muted-foreground">
          Belum ada produk terjual pada periode ini.
        </p>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="Top 5 Produk Paling Laris" subtitle={cardSubtitle}>
      <ChartContainer config={CHART_CONFIG} className="h-64 w-full">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
          accessibilityLayer
          title="Top 5 Produk Paling Laris"
          desc={`Grafik batang ${data.length} produk paling laris berdasarkan unit terjual, ${cardSubtitle}.`}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tickLine={false}
            axisLine={false}
            fontSize={12}
            tick={<ProductTick />}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="units" fill="var(--color-units)" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
