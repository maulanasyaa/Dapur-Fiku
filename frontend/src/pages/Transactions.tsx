import { Mic, PenLine } from 'lucide-react';
import { useState } from 'react';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { useAppPreferences } from '@/providers/app-preferences';
import { useIngredients } from '@/providers/IngredientsContext';
import { useHppMenu } from '@/hooks/useHppMenu';
import ManualPanel from '@/components/transactions/ManualPanel';
import VoicePanel from '@/components/transactions/VoicePanel';
import { VoiceCart } from '@/components/transactions/VoiceCart';
import {
  createUid,
  draftFromExtract,
  newTransactionItem,
  splitExtractItems,
  type ExtractResult,
  type TransactionItemDraft,
  type VoiceCartItem,
} from '@/components/transactions/transactions-form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import type { TransactionType } from '@/types/transaction';

type Mode = 'voice' | 'manual';

// "!" menimpa style default shadcn (Radix: data-state, Base UI: data-active).
const triggerClass = [
  'relative z-10 h-12 w-full gap-2 rounded-full border-transparent bg-transparent text-sm font-semibold shadow-none',
  'text-muted-foreground! transition-colors duration-300 hover:text-foreground motion-reduce:transition-none',
  'data-[state=active]:border-transparent! data-[state=active]:bg-transparent! data-[state=active]:text-primary-foreground! data-[state=active]:shadow-none!',
  'data-active:border-transparent! data-active:bg-transparent! data-active:text-primary-foreground! data-active:shadow-none!',
  'dark:data-[state=active]:bg-transparent! dark:data-active:bg-transparent!',
  'focus-visible:border-transparent focus-visible:ring-ring/40',
].join(' ');

function TransactionsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr] lg:gap-6">
      {/* Panel kiri (mode suara/manual) */}
      <div className="space-y-4">
        <div className="flex gap-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-12 flex-1 animate-pulse rounded-full bg-muted"
            />
          ))}
        </div>
        <div className="animate-pulse space-y-4 rounded-2xl border bg-card p-5">
          <div className="h-24 rounded-xl bg-muted" />
          <div className="h-10 w-44 rounded-full bg-muted" />
          <div className="h-32 rounded-xl bg-muted" />
          <div className="h-12 w-full rounded-full bg-muted" />
        </div>
      </div>

      {/* Kartu draf transaksi (kanan) */}
      <div className="animate-pulse space-y-4 self-start rounded-2xl border bg-card p-5">
        <div className="h-6 w-44 rounded bg-muted" />
        <div className="h-28 rounded-xl bg-muted" />
        <div className="h-12 w-full rounded-full bg-muted" />
      </div>
    </div>
  );
}

function Transactions() {
  // Subscribe ke preferensi agar format uang re-render saat berubah.
  useAppPreferences();
  const { isLoading: ingredientsLoading } = useIngredients();
  const { isLoading: productsLoading } = useHppMenu();
  const baseLoading = ingredientsLoading || productsLoading;
  const [mode, setMode] = useState<Mode>('voice');
  const [voiceItems, setVoiceItems] = useState<VoiceCartItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleVoiceResult = (result: ExtractResult) => {
    // Satu ucapan bisa berisi beberapa barang ("nastar 2 jar sama bluder 3 pcs").
    const cartItems = splitExtractItems(result).map((part): VoiceCartItem => {
      const draft = draftFromExtract(part);
      return {
        ...newTransactionItem(),
        ...draft.items[0],
        type: draft.type,
        key: createUid(),
      };
    });
    setVoiceItems((prev) => [...prev, ...cartItems]);
  };

  const patchVoiceItem = (key: string, patch: Partial<TransactionItemDraft>) =>
    setVoiceItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, ...patch } : i))
    );

  const removeVoiceItem = (key: string) =>
    setVoiceItems((prev) => prev.filter((i) => i.key !== key));

  const clearVoice = () => {
    setVoiceItems([]);
  };

  const handleVoiceSubmit = async () => {
    if (voiceItems.length === 0) return;

    // Kelompokkan item berdasarkan jenis; tiap jenis jadi satu transaksi.
    // Penjualan juga dipecah per nama pelanggan (customerName di header).
    const groups = new Map<
      string,
      { type: TransactionType; customerName?: string; items: VoiceCartItem[] }
    >();
    for (const item of voiceItems) {
      const key =
        item.type === 'penjualan'
          ? `${item.type}|${(item.customerName ?? '').trim()}`
          : item.type;
      const group =
        groups.get(key) ??
        {
          type: item.type,
          customerName:
            item.type === 'penjualan'
              ? item.customerName?.trim() || undefined
              : undefined,
          items: [],
        };
      group.items.push(item);
      groups.set(key, group);
    }

    for (const { type, customerName, items } of groups.values()) {
      const itemsValid = items.every((i) => {
        const qty = Number(i.quantity);
        const price = Number(i.unitPrice);
        const hasName =
          type === 'pembelian-bahan' ? !!i.ingredientId : !!i.itemName.trim();
        return (
          hasName && Number.isFinite(qty) && qty > 0 && Number.isFinite(price) && price >= 0
        );
      });
      if (!itemsValid) {
        toast.error(`Lengkapi semua item ${type} (nama/bahan, jumlah, harga)`);
        return;
      }
    }

    setSubmitting(true);
    try {
      let savedCount = 0;
      for (const { type, customerName, items } of groups.values()) {
        const body: Record<string, unknown> = {
          type,
          date: new Date().toISOString().slice(0, 10),
          category: type,
          source: 'voice',
          items: items.map((i) => ({
            ...(type === 'pembelian-bahan'
              ? { ingredientId: i.ingredientId }
              : {
                  itemName: i.itemName.trim(),
                  unit: i.unit.trim() || 'pcs',
                }),
            quantity: Number(i.quantity),
            unitPrice: Number(i.unitPrice),
            note: i.note.trim() || undefined,
          })),
        };
        if (type === 'penjualan') {
          body.paymentStatus = 'lunas';
          body.customerName = customerName;
        }
        await api.post('/transactions', { ...body, requestId: createUid() });
        savedCount += 1;
      }
      toast.success(`${savedCount} transaksi disimpan`);
      clearVoice();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan transaksi');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppSidebar>
      <div className="mx-auto w-full max-w-md px-4 py-4 sm:max-w-xl lg:max-w-6xl lg:px-8 lg:py-8">
        <header className="mb-4 lg:mb-8">
          <h1 className="font-heading text-3xl font-semibold lg:text-5xl">
            Catat Transaksi
          </h1>
          <p className="mt-1 hidden text-muted-foreground lg:block">
            Catat penjualan dan belanja bahan lewat suara atau isi manual.
          </p>
        </header>

        {baseLoading ? (
          <TransactionsSkeleton />
        ) : (
          <Tabs
            value={mode}
            onValueChange={(v) => setMode(v as Mode)}
            className="gap-4 lg:gap-6"
          >
          <TabsList className="relative grid h-auto! w-full grid-cols-2 gap-0 rounded-full bg-secondary p-1.5 group-data-horizontal/tabs:h-auto! lg:w-96">
            <span
              aria-hidden
              className={cn(
                'absolute inset-y-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded-full bg-primary shadow-sm',
                'transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none',
                mode === 'manual' ? 'translate-x-full' : 'translate-x-0'
              )}
            />
            <TabsTrigger value="voice" className={triggerClass}>
              <Mic className="size-4" />
              Mode Suara
            </TabsTrigger>
            <TabsTrigger value="manual" className={triggerClass}>
              <PenLine className="size-4" />
              Mode Manual
            </TabsTrigger>
          </TabsList>

          <TabsContent value="voice">
            <VoicePanel
              onResult={handleVoiceResult}
              side={
                <VoiceCart
                  items={voiceItems}
                  submitting={submitting}
                  onPatchItem={patchVoiceItem}
                  onRemoveItem={removeVoiceItem}
                  onClear={clearVoice}
                  onSubmit={handleVoiceSubmit}
                />
              }
            />
          </TabsContent>
          <TabsContent value="manual">
            <ManualPanel />
          </TabsContent>
          </Tabs>
        )}
      </div>
    </AppSidebar>
  );
}

export default Transactions;
