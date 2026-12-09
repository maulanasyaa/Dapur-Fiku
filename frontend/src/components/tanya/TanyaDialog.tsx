import { useState, type FormEvent } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';

interface PredictMenu {
  menu_id: string;
  menu_name: string;
  score: number;
  sales_unit: string;
  catalog_selling_price_idr: number;
}

interface PredictHpp {
  menu_name: string;
  hpp_per_sales_unit_idr: number;
  total_production_cost_batch_idr: number;
  batch_yield_qty: number;
  sales_unit: string;
  catalog_selling_price_idr: number;
  gross_profit_per_unit_idr: number;
  gross_margin_pct: number;
}

interface PredictRecipeItem {
  material_name: string;
  quantity_per_batch: number;
  unit: string;
  cost_per_unit_idr: number;
  ingredient_cost_per_batch_idr: number;
}

interface PredictResponse {
  text: string;
  intent: string;
  confidence?: number | null;
  model_name?: string;
  menu?: PredictMenu | null;
  hpp?: PredictHpp;
  recipe?: { menu_name: string; items: PredictRecipeItem[] };
  message?: string;
}

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const INTENT_LABEL: Record<string, string> = {
  catat_pembelian: 'Catat Pembelian',
  catat_penjualan: 'Catat Penjualan',
  tanya_hpp: 'Tanya HPP',
  tanya_resep: 'Tanya Resep',
  tanya_riwayat: 'Tanya Riwayat',
  lain_lain: 'Lain-lain',
};

interface TanyaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TanyaDialog({ open, onOpenChange }: TanyaDialogProps) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictResponse | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.post<PredictResponse>('/ai/predict', {
        text: text.trim(),
      });
      setResult(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal bertanya');
    } finally {
      setLoading(false);
    }
  };

  const isDraftIntent = result?.intent.startsWith('catat_');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] w-[calc(100%-2rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0 xl:max-w-3xl">
        <DialogHeader className="border-b border-border px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-muted/50">
                <Sparkles className="size-5 text-foreground" />
              </div>
              <div>
                <DialogTitle className="font-heading text-2xl font-semibold tracking-tight">
                  Tanya AI
                </DialogTitle>
                <DialogDescription className="text-sm">
                  Tanya HPP &amp; resep dari datamu.
                </DialogDescription>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Tutup"
              onClick={() => onOpenChange(false)}
              className="size-9 rounded-full"
            >
              <X className="size-4" />
            </Button>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex gap-2 border-b border-border px-6 py-4"
        >
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='Contoh: "berapa hpp ayam goreng?"'
            maxLength={500}
            autoFocus
            className="h-11 bg-card text-base"
          />
          <Button
            type="submit"
            disabled={!text.trim() || loading}
            className="h-11 w-fit shrink-0 gap-2 rounded-full px-5"
          >
            {loading ? (
              <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
            ) : (
              <Send className="size-4" />
            )}
            Tanya
          </Button>
        </form>

        <div className="min-h-40 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {result && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="gap-1.5">
                  <Bot className="size-3.5" />
                  {INTENT_LABEL[result.intent] ?? result.intent}
                </Badge>
                {result.confidence != null && (
                  <span className="text-xs text-muted-foreground">
                    keyakinan {Math.round(result.confidence * 100)}%
                  </span>
                )}
                {result.menu && (
                  <Badge variant="outline" className="gap-1.5">
                    <Sparkles className="size-3.5" />
                    {result.menu.menu_name}
                  </Badge>
                )}
              </div>

              {isDraftIntent ? (
                <div className="rounded-xl border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                  Pencatatan transaksi lewat Tanya AI belum tersedia. Gunakan{' '}
                  <span className="font-medium text-foreground">
                    Mode Suara / Manual
                  </span>{' '}
                  di halaman Catat Transaksi.
                </div>
              ) : (
                <>
                  {result.message && (
                    <p className="text-sm text-muted-foreground">
                      {result.message}
                    </p>
                  )}

                  {result.hpp && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-xs text-muted-foreground">HPP per unit</p>
                        <p className="mt-1 text-xl font-semibold tabular-nums">
                          {rupiah.format(result.hpp.hpp_per_sales_unit_idr)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          per {result.hpp.sales_unit}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-xs text-muted-foreground">Harga jual</p>
                        <p className="mt-1 text-xl font-semibold tabular-nums">
                          {rupiah.format(result.hpp.catalog_selling_price_idr)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          laba {rupiah.format(result.hpp.gross_profit_per_unit_idr)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-xs text-muted-foreground">Margin</p>
                        <p className="mt-1 text-xl font-semibold tabular-nums">
                          {Math.round(result.hpp.gross_margin_pct * 100)}%
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-xs text-muted-foreground">
                          Biaya produksi per batch
                        </p>
                        <p className="mt-1 text-xl font-semibold tabular-nums">
                          {rupiah.format(result.hpp.total_production_cost_batch_idr)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          hasil {result.hpp.batch_yield_qty} {result.hpp.sales_unit}
                        </p>
                      </div>
                    </div>
                  )}

                  {result.recipe && (
                    <div>
                      <p className="mb-2 text-sm font-semibold">
                        Resep {result.recipe.menu_name}
                      </p>
                      <ul className="divide-y rounded-xl border border-border">
                        {result.recipe.items.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                          >
                            <span>{item.material_name}</span>
                            <span className="text-muted-foreground">
                              {item.quantity_per_batch} {item.unit} ·{' '}
                              {rupiah.format(item.ingredient_cost_per_batch_idr)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {!result && !loading && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Coba: "berapa hpp ayam goreng?" atau "resep nastar?"
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
