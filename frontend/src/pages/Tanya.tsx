import { useState, type FormEvent } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { useAppPreferences } from '@/providers/app-preferences';

interface PredictMenu {
  menu_id: string;
  menu_name: string;
  score: number;
  sales_unit: string;
  catalog_selling_price_idr: number;
}

interface PredictDraft {
  type?: 'sale' | 'purchase' | null;
  item_name?: string | null;
  menu_id?: string | null;
  qty?: number | null;
  unit?: string | null;
  total_price?: number | null;
  missing_fields: string[];
  requires_clarification?: boolean;
  questions?: string[];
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
  draft?: PredictDraft;
  hpp?: PredictHpp;
  recipe?: { menu_name: string; items: PredictRecipeItem[] };
  message?: string;
  missing_fields?: string[];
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

export default function Tanya() {
  useAppPreferences();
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

  return (
    <AppSidebar>
      <div className="mx-auto w-full max-w-md px-4 py-4 sm:max-w-xl lg:max-w-4xl lg:px-8 lg:py-8">
        <header className="mb-6 lg:mb-8">
          <h1 className="font-heading text-3xl font-semibold lg:text-5xl">
            Tanya AI
          </h1>
          <p className="mt-1 text-muted-foreground">
            Tanya HPP, resep, atau minta dicatatkan transaksi.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='Contoh: "berapa hpp klappertart?"'
            maxLength={500}
            className="h-12 bg-card text-base"
          />
          <Button
            type="submit"
            disabled={!text.trim() || loading}
            className="h-12 w-fit shrink-0 gap-2 rounded-full px-5"
          >
            {loading ? (
              <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
            ) : (
              <Send className="size-4" />
            )}
            Tanya
          </Button>
        </form>

        {result && (
          <div className="mt-6 space-y-4">
            <Card className="rounded-2xl">
              <CardContent className="space-y-4 p-5">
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

                {result.message && (
                  <p className="text-sm text-muted-foreground">
                    {result.message}
                  </p>
                )}

                {/* HPP */}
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

                {/* Resep */}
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

                {/* Draft transaksi */}
                {result.draft && (
                  <div className="rounded-xl border border-border bg-muted/20 p-4">
                    <p className="mb-2 text-sm font-semibold">
                      Draf transaksi
                    </p>
                    <dl className="space-y-1 text-sm">
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Item</dt>
                        <dd>{result.draft.item_name ?? '—'}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Jumlah</dt>
                        <dd>
                          {result.draft.qty ?? '—'}{' '}
                          {result.draft.unit ?? ''}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Total</dt>
                        <dd>
                          {result.draft.total_price != null
                            ? rupiah.format(result.draft.total_price)
                            : '—'}
                        </dd>
                      </div>
                    </dl>
                    {result.draft.requires_clarification && (
                      <div className="mt-3 space-y-1 border-t border-border pt-3">
                        <p className="text-xs text-muted-foreground">
                          Perlu dilengkapi: {result.draft.missing_fields.join(', ')}
                        </p>
                        {result.draft.questions?.map((q, i) => (
                          <p key={i} className="text-xs">
                            {q}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppSidebar>
  );
}
