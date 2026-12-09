import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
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
  source?: 'gemini' | 'template' | 'empty' | null;
  fallback_reason?: string | null;
}

interface SummaryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  startDate?: string;
  endDate?: string;
}

const SOURCE_LABEL: Record<string, { label: string; className: string }> = {
  gemini: { label: 'AI (Gemini)', className: 'bg-primary/10 text-primary' },
  template: { label: 'Template', className: 'bg-muted text-muted-foreground' },
  empty: { label: 'Belum ada data', className: 'bg-muted text-muted-foreground' },
};

export function SummaryDialog({ open, onOpenChange, startDate, endDate }: SummaryDialogProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SummaryResponse | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setResult(null);

    const periodLabel =
      startDate && endDate
        ? `${startDate.slice(0, 7).replace('-', ' ')}`
        : undefined;

    api
      .post<SummaryResponse>('/ai/summary', {
        periodLabel,
        startDate,
        endDate,
      })
      .then(({ data }) => {
        if (active) setResult(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        toast.error(err instanceof Error ? err.message : 'Gagal membuat ringkasan');
        onOpenChange(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const source = result ? SOURCE_LABEL[result.source ?? ''] : undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-xl font-semibold">
            <Sparkles className="size-5 text-primary" />
            Ringkasan Periode
          </DialogTitle>
          <DialogDescription>
            Narasi ringkasan penjualan, pembelian, dan pengeluaran.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-32">
          {loading ? (
            <div className="space-y-2">
              <div className="h-4 w-full animate-pulse rounded bg-muted" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
            </div>
          ) : result ? (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-foreground">
                {result.summary}
              </p>
              {source && (
                <Badge variant="secondary" className={source.className}>
                  {source.label}
                </Badge>
              )}
              {result.fallback_reason && (
                <p className="text-xs text-muted-foreground">
                  AI tidak tersedia ({result.fallback_reason}), memakai template.
                </p>
              )}
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
