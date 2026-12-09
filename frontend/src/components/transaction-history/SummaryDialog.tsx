import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  RefreshCw,
  ShoppingBasket,
  Sparkles,
  Wallet,
  Receipt,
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
    label: 'AI Generated',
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

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

function formatPeriod(date?: string) {
  if (!date) return 'Semua periode';

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date.slice(0, 10)}T12:00:00Z`));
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
      icon: 'text-emerald-600 dark:text-emerald-400',
      amount: 'text-emerald-700 dark:text-emerald-400',
    },
    expense: {
      icon: 'text-rose-600 dark:text-rose-400',
      amount: 'text-rose-700 dark:text-rose-400',
    },
    neutral: {
      icon: 'text-muted-foreground',
      amount: 'text-foreground',
    },
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/30">
      <div className="mb-3 flex items-center gap-2">
        <Icon className={`size-4 ${styles[type].icon}`} />
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
      </div>

      <p
        className={`text-lg font-semibold tracking-tight tabular-nums sm:text-xl ${styles[type].amount}`}
      >
        {formatCurrency(amount)}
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
    <div className="space-y-5 animate-pulse">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 rounded-xl border border-border bg-muted/50"
          />
        ))}
      </div>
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
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SummaryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const fetchSummary = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true);
      setResult(null);
      setError(null);

      const periodLabel =
        startDate && endDate
          ? startDate.slice(0, 7).replace('-', ' ')
          : undefined;

      try {
        const { data } = await api.post<SummaryResponse>(
          '/ai/summary',
          {
            periodLabel,
            startDate,
            endDate,
          },
          { signal },
        );

        if (!signal.aborted) {
          setResult(data);
        }
      } catch (err: unknown) {
        if (signal.aborted) return;

        const message =
          err instanceof Error
            ? err.message
            : 'Gagal membuat ringkasan. Silakan coba lagi.';

        setError(message);

        toast.error('Gagal membuat ringkasan', {
          description: message,
        });
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [startDate, endDate],
  );

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();

    void fetchSummary(controller.signal);

    return () => controller.abort();
  }, [open, fetchSummary, retryKey]);

  const handleRetry = () => {
    setRetryKey((prev) => prev + 1);
  };

  const metrics = result?.metrics;

  const net =
    metrics
      ? metrics.sales.amount -
        metrics.purchases.amount -
        metrics.expenses.amount
      : 0;

  const source = result?.source
    ? SOURCE_CONFIG[result.source]
    : null;

  const SourceIcon = source?.icon;

  const isPositive = net >= 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-3xl gap-0 overflow-y-auto p-0 xl:max-w-4xl">
        {/* Header */}
        <DialogHeader className="border-b border-border px-5 py-5 text-left sm:px-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-muted/50">
              <Sparkles className="size-5 text-foreground" />
            </div>

            <Badge
              variant="outline"
              className="gap-1.5 font-normal text-muted-foreground"
            >
              <Sparkles className="size-3" />
              AI Insights
            </Badge>
          </div>

          <DialogTitle className="font-heading text-2xl font-semibold tracking-tight">
            Ringkasan Periode
          </DialogTitle>

          <DialogDescription className="text-sm">
            {startDate && endDate
              ? `${formatPeriod(startDate)} – ${formatPeriod(endDate)}`
              : 'Ringkasan transaksi berdasarkan periode yang dipilih.'}
          </DialogDescription>
        </DialogHeader>

        {/* Content */}
        <div className="space-y-6 px-5 py-5 sm:px-6">
          {loading ? (
            <SummarySkeleton />
          ) : error ? (
            <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-center">
              <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10">
                <AlertCircle className="size-5 text-destructive" />
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium">
                  Ringkasan gagal dibuat
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {error}
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleRetry}
              >
                <RefreshCw className="mr-2 size-3.5" />
                Coba lagi
              </Button>
            </div>
          ) : result && metrics ? (
            <>
              {/* Financial Overview */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">
                    Ikhtisar Keuangan
                  </h3>

                  {source && (
                    <Badge variant="secondary" className="gap-1.5 text-xs font-normal">
                      {SourceIcon && <SourceIcon className="size-3" />}
                      {source.label}
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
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

                  <MetricCard
                    label="Selisih"
                    amount={Math.abs(net)}
                    icon={Wallet}
                    type="neutral"
                  />
                </div>

                {/* Net Result */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${
                    isPositive
                      ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20'
                      : 'border-rose-200 bg-rose-50/50 dark:border-rose-900 dark:bg-rose-950/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex size-9 items-center justify-center rounded-lg ${
                        isPositive
                          ? 'bg-emerald-100 dark:bg-emerald-900/40'
                          : 'bg-rose-100 dark:bg-rose-900/40'
                      }`}
                    >
                      {isPositive ? (
                        <ArrowUpRight className="size-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <ArrowDownRight className="size-4 text-rose-600 dark:text-rose-400" />
                      )}
                    </div>

                    <div>
                      <p className="text-sm font-medium">
                        {isPositive ? 'Surplus' : 'Defisit'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Penjualan dikurangi seluruh biaya
                      </p>
                    </div>
                  </div>

                  <p
                    className={`text-base font-bold tabular-nums ${
                      isPositive
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {isPositive ? '+' : '-'}
                    {formatCurrency(Math.abs(net))}
                  </p>
                </div>
              </section>

              {/* AI Analysis */}
              {result.summary && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold">
                      Analisis Periode
                    </h3>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4">
                    <p className="whitespace-pre-wrap text-sm leading-7 text-foreground">
                      {result.summary}
                    </p>
                  </div>
                </section>
              )}

              {/* Fallback Notice */}
              {result.fallback_reason && (
                <div className="flex items-start gap-2.5 rounded-lg bg-muted/50 p-3">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    AI sedang tidak tersedia. Ringkasan dibuat
                    menggunakan template.
                  </p>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <DialogFooter className="border-t border-border bg-muted/20 px-5 py-4 sm:px-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto"
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
