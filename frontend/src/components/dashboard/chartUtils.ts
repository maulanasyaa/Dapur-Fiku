import type { CurrencyCode } from '@/providers/app-preferences';

const CURRENCY_LOCALE: Record<CurrencyCode, string> = {
  IDR: 'id-ID',
  USD: 'en-US',
  MYR: 'ms-MY',
  SGD: 'en-SG',
  JPY: 'ja-JP',
};

export type ChartColorIndex = 1 | 2 | 3 | 4 | 5;

/**
 * Warna seri grafik. Token `--chart-*` di index.css tetap dipakai; di mode
 * terang dicampur 30% `--foreground` supaya kontrasnya terhadap kartu tetap
 * di atas 3:1 (3,3–3,9:1) tanpa membuat warnanya terlalu gelap. Di mode gelap
 * token aslinya sudah kontras.
 */
export function chartThemeColor(index: ChartColorIndex): {
  light: string;
  dark: string;
} {
  return {
    light: `color-mix(in oklch, var(--chart-${index}) 70%, var(--foreground))`,
    dark: `var(--chart-${index})`,
  };
}

/** Format nominal ringkas yang mengikuti mata uang & locale aktif. */
export function formatCompactCurrency(
  value: number,
  currency: CurrencyCode = 'IDR'
): string {
  const locale = CURRENCY_LOCALE[currency] ?? 'id-ID';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}
