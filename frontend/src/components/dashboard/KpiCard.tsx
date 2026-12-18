import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface KpiDelta {
  /** teks perbandingan, mis. "vs minggu lalu" */
  text: string;
  /** arah panah */
  trend?: 'up' | 'down' | 'flat';
  /**
   * Makna arah bagi pembaca. Warna mengikuti semantik, bukan hanya arah.
   * - positive: naik itu baik (hijau)
   * - negative: naik itu buruk / turun itu buruk (merah)
   * - neutral: tidak baik/buruk (abu-abu)
   */
  tone?: 'positive' | 'negative' | 'neutral';
}

interface KpiCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  iconClassName?: string;
  delta?: KpiDelta;
}

const TREND_ICON: Record<NonNullable<KpiDelta['trend']>, LucideIcon> = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  flat: ArrowUpRight,
};

const DELTA_TONE_CLASS: Record<NonNullable<KpiDelta['tone']>, string> = {
  positive: 'bg-success/15 text-success',
  negative: 'bg-expense/15 text-expense',
  neutral: 'bg-muted text-muted-foreground',
};

export function KpiCard({ label, value, icon: Icon, iconClassName, delta }: KpiCardProps) {
  const TrendIcon = delta ? TREND_ICON[delta.trend ?? 'flat'] : null;
  const deltaTone = delta ? DELTA_TONE_CLASS[delta.tone ?? 'neutral'] : null;

  return (
    <Card className="rounded-2xl py-0">
      <CardContent className="flex flex-col gap-2.5 p-4">
        {/* header: label + icon (aksen di sudut kanan) */}
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm leading-snug text-muted-foreground">{label}</p>
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-full',
              iconClassName ?? 'bg-muted text-muted-foreground'
            )}
          >
            <Icon className="size-4.5" />
          </span>
        </div>

        {/* hero value */}
        <p className="font-heading text-3xl font-semibold leading-tight tabular-nums break-words">
          {value}
        </p>

        {/* delta chip */}
        {delta && TrendIcon && deltaTone && (
          <span
            className={cn(
              'inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium',
              deltaTone
            )}
          >
            <TrendIcon className="size-3.5" />
            {delta.text}
          </span>
        )}
      </CardContent>
    </Card>
  );
}
