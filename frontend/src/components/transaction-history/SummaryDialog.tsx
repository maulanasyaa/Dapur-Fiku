import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Minus,
  Receipt,
  RefreshCw,
  ShoppingBasket,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAppPreferences } from '@/providers/app-preferences';

import { formatRupiah, formatShortDate } from './formatters';

interface SummaryResponse {
  summary: string;
  source: 'gemini' | 'template' | 'empty' | null;
  fallback_reason?: string | null;
  metrics: {
    sales: { amount: number; count: number };
    purchases: { amount: number; count: number };
    expenses: { amount: number; count: number };
  };
}

interface SummaryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  startDate?: string;
  endDate?: string;
}

const SOURCE_CONFIG = {
  gemini: {
    label: 'Dibuat AI',
    icon: Sparkles,
  },
  template: {
    label: 'Template',
    icon: Check,
  },
  empty: {
    label: 'Belum ada data',
    icon: null,
  },
} as const;

function formatMonthYear(date?: string) {
  if (!date) return undefined;
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date.slice(0, 10)}T12:00:00Z`));
}

function formatPeriodLabel(startDate?: string, endDate?: string) {
  if (!startDate) return 'Semua periode';
  const start = formatShortDate(startDate);
  if (!endDate || endDate === startDate) return start;
  return `${start} – ${formatShortDate(endDate)}`;
}

function formatSummaryPeriodLabel(startDate?: string, endDate?: string) {
  if (!startDate) return undefined;
  const start = formatMonthYear(startDate);
  const end = formatMonthYear(endDate ?? startDate);
  if (!start || !end || start === end) return start;
  return `${start} – ${end}`;
}

interface MetricCardProps {
  label: string;
  amount: number;
  count?: number;
  icon: React.ElementType;
  type: 'income' | 'expense' | 'neutral';
}

function MetricCard({
  label,
  amount,
  count,
  icon: Icon,
  type,
}: MetricCardProps) {
  const styles = {
    income: {
      icon: 'text-success',
      amount: 'text-success',
    },
    expense: {
      icon: 'text-expense',
      amount: 'text-expense',
    },
    neutral: {
      icon: 'text-muted-foreground',
      amount: 'text-foreground',
    },
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <Icon aria-hidden="true" className={`size-4 ${styles[type].icon}`} />
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
      </div>

      <p
        className={`text-lg font-semibold tracking-tight tabular-nums sm:text-xl ${styles[type].amount}`}
      >
        {formatRupiah(amount)}
      </p>

      {count !== undefined && (
        <p className="mt-1 text-xs text-muted-foreground">
          {count} transaksi
        </p>
      )}
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="space-y-5 motion-safe:animate-pulse" aria-hidden="true">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-28 rounded-xl border border-border bg-muted/50"
          />
        ))}
      </div>
      <div className="h-24 rounded-xl bg-muted/50" />
      <div className="h-32 rounded-xl bg-muted/50" />
    </div>
  );
}

export function SummaryDialog({
  open,
  onOpenChange,
  startDate,
  endDate,
}: SummaryDialogProps) {
  // Subscribe ke preferensi agar format mata uang/tanggal ikut berubah.
  useAppPreferences();

  const [retryKey, setRetryKey] = useState(0);

  const effectiveEndDate = startDate ? (endDate ?? startDate) : undefined;
  const requestKey = `${open}|${startDate ?? ''}|${effectiveEndDate ?? ''}|${retryKey}`;
  const [state, setState] = useState<{
    key: string;
    result: SummaryResponse | null;
    error: string | null;
  }>({ key: '', result: null, error: null });

  const loading = open && state.key !== requestKey;
  const result = state.key === requestKey ? state.result : null;
  const error = state.key === requestKey ? state.error : null;

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    const periodLabel = formatSummaryPeriodLabel(
      startDate,
      effectiveEndDate
    );

    api
      .post<SummaryResponse>(
        '/ai/summary',
        {
          periodLabel,
          startDate,
          endDate: effectiveEndDate,
        },
        { signal: controller.signal }
      )
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setState({ key: requestKey, result: data, error: null });
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;

        const message =
          err instanceof Error
            ? err.message
            : 'Gagal membuat ringkasan. Silakan coba lagi.';

        setState({ key: requestKey, result: null, error: message });

        toast.error('Gagal membuat ringkasan', {
          description: message,
        });
      });

    return () => controller.abort();
  }, [open, requestKey, startDate, effectiveEndDate]);

  const handleRetry = () => {
    setRetryKey((prev) => prev + 1);
  };

  const metrics = result?.metrics;

  const net = metrics
    ? metrics.sales.amount -
      metrics.purchases.amount -
      metrics.expenses.amount
    : 0;

  const source = result?.source ? SOURCE_CONFIG[result.source] : null;
  const SourceIcon = source?.icon;

  const netTone = net > 0 ? 'surplus' : net < 0 ? 'defisit' : 'seimbang';
  const netLabel =
    netTone === 'surplus'
      ? 'Surplus'
      : netTone === 'defisit'
        ? 'Defisit'
        : 'Seimbang';
  const netDescription =
    netTone === 'seimbang'
      ? 'Penjualan sama dengan seluruh biaya'
      : 'Penjualan dikurangi seluruh biaya';
  const netDisplay = `${net > 0 ? '+' : net < 0 ? '-' : ''}${formatRupiah(
    Math.abs(net)
  )}`;
  const netStyles =
    netTone === 'surplus'
      ? {
          box: 'border-success/30 bg-success/10',
          icon: 'bg-success/15 text-success',
          amount: 'text-success',
          Icon: ArrowUpRight,
        }
      : netTone === 'defisit'
        ? {
            box: 'border-expense/30 bg-expense/10',
            icon: 'bg-expense/15 text-expense',
            amount: 'text-expense',
            Icon: ArrowDownRight,
          }
        : {
            box: 'border-border bg-muted/30',
            icon: 'bg-muted text-muted-foreground',
            amount: 'text-foreground',
            Icon: Minus,
          };
  const NetIcon = netStyles.Icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl gap-0 overflow-y-auto p-0 xl:max-w-4xl">
        {/* Header */}
        <DialogHeader className="border-b border-border px-5 py-5 text-left sm:px-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-muted/50">
              <Sparkles aria-hidden="true" className="size-5 text-foreground" />
            </div>

            <Badge
              variant="outline"
              className="gap-1.5 font-normal text-muted-foreground"
            >
              <Sparkles aria-hidden="true" className="size-3" />
              AI Insights
            </Badge>
          </div>

          <DialogTitle className="font-heading text-2xl font-semibold tracking-tight">
            Ringkasan Periode
          </DialogTitle>

          <DialogDescription className="text-sm">
            {startDate
              ? `Ringkasan transaksi periode ${formatPeriodLabel(startDate, effectiveEndDate)}.`
              : 'Ringkasan seluruh transaksi Anda.'}
          </DialogDescription>
        </DialogHeader>

        {/* Content */}
        <div className="space-y-6 px-5 py-5 sm:px-6" aria-busy={loading}>
          {loading ? (
            <SummarySkeleton />
          ) : error ? (
            <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-center">
              <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10">
                <AlertCircle
                  aria-hidden="true"
                  className="size-5 text-destructive"
                />
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium">Ringkasan gagal dibuat</p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {error}
                </p>
              </div>

              <Button
                variant="outline"
                className="h-11 px-4"
                onClick={handleRetry}
              >
                <RefreshCw aria-hidden="true" className="mr-2 size-3.5" />
                Coba lagi
              </Button>
            </div>
          ) : result && metrics ? (
            <>
              {/* Financial Overview */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Ikhtisar Keuangan</h3>

                  {source && (
                    <Badge
                      variant="secondary"
                      className="gap-1.5 text-xs font-normal"
                    >
                      {SourceIcon && (
                        <SourceIcon aria-hidden="true" className="size-3" />
                      )}
                      {source.label}
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <MetricCard
                    label="Penjualan"
                    amount={metrics.sales.amount}
                    count={metrics.sales.count}
                    icon={ArrowUpRight}
                    type="income"
                  />

                  <MetricCard
                    label="Pembelian Bahan"
                    amount={metrics.purchases.amount}
                    count={metrics.purchases.count}
                    icon={ShoppingBasket}
                    type="expense"
                  />

                  <MetricCard
                    label="Pengeluaran"
                    amount={metrics.expenses.amount}
                    count={metrics.expenses.count}
                    icon={Receipt}
                    type="expense"
                  />
                </div>

                {/* Net Result */}
                <div
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border p-4',
                    netStyles.box
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'flex size-9 items-center justify-center rounded-lg',
                        netStyles.icon
                      )}
                    >
                      <NetIcon aria-hidden="true" className="size-4" />
                    </div>

                    <div>
                      <p className="text-sm font-medium">{netLabel}</p>
                      <p className="text-xs text-muted-foreground">
                        {netDescription}
                      </p>
                    </div>
                  </div>

                  <p
                    className={cn(
                      'text-base font-bold tabular-nums',
                      netStyles.amount
                    )}
                  >
                    {netDisplay}
                  </p>
                </div>
              </section>

              {/* AI Analysis */}
              {result.summary && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles
                      aria-hidden="true"
                      className="size-4 text-muted-foreground"
                    />
                    <h3 className="text-sm font-semibold">
                      Analisis Periode
                    </h3>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4">
                    <p className="text-sm leading-7 whitespace-pre-wrap text-foreground">
                      {result.summary}
                    </p>
                  </div>
                </section>
              )}

              {/* Fallback Notice */}
              {result.fallback_reason && (
                <div className="flex items-start gap-2.5 rounded-lg bg-muted/50 p-3">
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  />

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    AI sedang tidak tersedia. Ringkasan dibuat menggunakan
                    template.
                  </p>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <DialogFooter className="sticky bottom-0 z-10 mx-0 mb-0 border-t border-border bg-popover/95 px-5 py-4 backdrop-blur-sm sm:px-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-11 w-full sm:h-9 sm:w-auto"
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
