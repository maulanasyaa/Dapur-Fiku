import { Mic, PenLine } from 'lucide-react';
import { useRef, useState } from 'react';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { useIngredients } from '@/providers/IngredientsContext';
import { useHppMenu } from '@/hooks/useHppMenu';
import ManualPanel from '@/components/transactions/ManualPanel';
import VoicePanel from '@/components/transactions/VoicePanel';
import { VoiceCart } from '@/components/transactions/VoiceCart';
import {
  createUid,
  DEFAULT_CATEGORY,
  draftFromExtract,
  newTransactionItem,
  splitExtractItems,
  todayLocalDate,
  type ExtractResult,
  type VoiceCartItem,
} from '@/components/transactions/transactions-form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import type { TransactionType } from '@/types/transaction';

type Mode = 'voice' | 'manual';

const TYPE_LABEL: Record<TransactionType, string> = {
  penjualan: 'penjualan',
  'pembelian-bahan': 'pembelian bahan',
  pengeluaran: 'pengeluaran',
};

// "!" menimpa style default shadcn (Radix: data-state, Base UI: data-active).
const triggerClass = [
  'relative z-10 h-12 w-full gap-2 rounded-full border-transparent bg-transparent text-sm font-semibold shadow-none',
  'text-muted-foreground! transition-colors duration-300 hover:text-foreground motion-reduce:transition-none',
  'data-[state=active]:border-transparent! data-[state=active]:bg-transparent! data-[state=active]:text-primary-foreground! data-[state=active]:shadow-none!',
  'data-active:border-transparent! data-active:bg-transparent! data-active:text-primary-foreground! data-active:shadow-none!',
  'dark:data-[state=active]:bg-transparent! dark:data-active:bg-transparent!',
  'focus-visible:border-transparent focus-visible:ring-ring/40',
].join(' ');

function PanelSkeleton() {
  return (
    <div className="motion-safe:animate-pulse space-y-4 rounded-2xl border bg-card p-5">
      <div className="h-24 rounded-xl bg-muted" />
      <div className="h-10 w-44 rounded-full bg-muted" />
      <div className="h-32 rounded-xl bg-muted" />
      <div className="h-12 w-full rounded-full bg-muted" />
    </div>
  );
}

function Transactions() {
  const { isLoading: ingredientsLoading } = useIngredients();
  const { products, isLoading: productsLoading } = useHppMenu();
  const [mode, setMode] = useState<Mode>('voice');
  const [voiceItems, setVoiceItems] = useState<VoiceCartItem[]>([]);
  const [voiceDate, setVoiceDate] = useState(todayLocalDate);
  const [submitting, setSubmitting] = useState(false);
  // requestId per grup + signature payload: retry aman, edit payload dapat id baru.
  const voiceRequestIds = useRef(new Map<string, string>());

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
    if (cartItems.length === 0) return 0;
    setVoiceItems((prev) => [...prev, ...cartItems]);
    return cartItems.length;
  };

  const patchVoiceItem = (key: string, patch: Partial<VoiceCartItem>) =>
    setVoiceItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, ...patch } : i))
    );

  const removeVoiceItem = (key: string) =>
    setVoiceItems((prev) => prev.filter((i) => i.key !== key));

  const clearVoice = () => {
    setVoiceItems([]);
    setVoiceDate(todayLocalDate());
    voiceRequestIds.current.clear();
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

    for (const { type, items } of groups.values()) {
      const itemsValid = items.every((i) => {
        const qty = Number(i.quantity);
        const price = Number(i.unitPrice);
        const hasName =
          type === 'pembelian-bahan'
            ? !!i.ingredientId
            : type === 'penjualan'
              ? products.some((p) => p.name === i.itemName.trim())
              : !!i.itemName.trim();
        return (
          hasName &&
          Number.isFinite(qty) &&
          qty > 0 &&
          Number.isFinite(price) &&
          price >= 0
        );
      });
      if (!itemsValid) {
        toast.error('Lengkapi item yang ditandai');
        return;
      }
    }
    if (!voiceDate) {
      toast.error('Tanggal transaksi wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const entries = [...groups.entries()].map(([groupKey, group]) => {
        const body: Record<string, unknown> = {
          type: group.type,
          date: voiceDate,
          category: DEFAULT_CATEGORY[group.type],
          source: 'voice',
          items: group.items.map((i) => {
            const note = i.note.trim();
            return {
              ...(group.type === 'pembelian-bahan'
                ? { ingredientId: i.ingredientId }
                : {
                    itemName: i.itemName.trim(),
                    unit: i.unit.trim() || 'pcs',
                  }),
              quantity: Number(i.quantity),
              unitPrice: Number(i.unitPrice),
              ...(note ? { note } : {}),
            };
          }),
        };
        if (group.type === 'penjualan') {
          body.paymentStatus = 'lunas';
          body.customerName = group.customerName;
        }
        const requestKey = `${groupKey}|${JSON.stringify(body)}`;
        let requestId = voiceRequestIds.current.get(requestKey);
        if (!requestId) {
          requestId = createUid();
          voiceRequestIds.current.set(requestKey, requestId);
        }
        return { group, requestKey, body: { ...body, requestId } };
      });

      const savedKeys = new Set<string>();
      const savedRequestKeys: string[] = [];
      const failures: { type: TransactionType; message: string }[] = [];
      let savedCount = 0;

      for (const entry of entries) {
        try {
          await api.post('/transactions', entry.body);
          entry.group.items.forEach((item) => savedKeys.add(item.key));
          savedRequestKeys.push(entry.requestKey);
          savedCount += 1;
        } catch (err) {
          failures.push({
            type: entry.group.type,
            message:
              err instanceof Error ? err.message : 'Gagal menyimpan transaksi',
          });
        }
      }

      savedRequestKeys.forEach((key) => voiceRequestIds.current.delete(key));
      if (savedKeys.size > 0) {
        setVoiceItems((prev) =>
          prev.filter((item) => !savedKeys.has(item.key))
        );
      }

      if (failures.length === 0) {
        toast.success(`${savedCount} transaksi disimpan`);
        clearVoice();
      } else if (savedCount > 0) {
        toast.error(
          `${savedCount} transaksi tersimpan, ${failures.length} gagal (${TYPE_LABEL[failures[0].type]}: ${failures[0].message}). Perbaiki item yang tersisa lalu simpan lagi.`
        );
      } else {
        toast.error(
          `Gagal menyimpan ${TYPE_LABEL[failures[0].type]}: ${failures[0].message}`
        );
      }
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
          <p className="mt-1 text-sm text-muted-foreground lg:text-base">
            Catat penjualan dan belanja bahan lewat suara atau isi manual.
          </p>
        </header>

        <Tabs
          value={mode}
          onValueChange={(v) => setMode(v as Mode)}
          className="gap-4 lg:gap-6"
        >
          <TabsList
            aria-label="Mode pencatatan transaksi"
            className="relative grid h-auto! w-full grid-cols-2 gap-0 rounded-full bg-secondary p-1.5 group-data-horizontal/tabs:h-auto! lg:w-96"
          >
            <span
              aria-hidden
              className={cn(
                'absolute inset-y-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded-full bg-primary shadow-sm',
                'transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none',
                mode === 'manual' ? 'translate-x-full' : 'translate-x-0'
              )}
            />
            <TabsTrigger value="voice" className={triggerClass}>
              <Mic className="size-4" aria-hidden />
              Mode Suara
            </TabsTrigger>
            <TabsTrigger value="manual" className={triggerClass}>
              <PenLine className="size-4" aria-hidden />
              Mode Manual
            </TabsTrigger>
          </TabsList>

          <TabsContent value="voice" keepMounted>
            {ingredientsLoading || productsLoading ? (
              <PanelSkeleton />
            ) : (
              <VoicePanel
                active={mode === 'voice'}
                onResult={handleVoiceResult}
                side={
                  <VoiceCart
                    items={voiceItems}
                    products={products}
                    productsLoading={productsLoading}
                    date={voiceDate}
                    onDateChange={setVoiceDate}
                    submitting={submitting}
                    onPatchItem={patchVoiceItem}
                    onRemoveItem={removeVoiceItem}
                    onClear={clearVoice}
                    onSubmit={handleVoiceSubmit}
                  />
                }
              />
            )}
          </TabsContent>
          <TabsContent value="manual" keepMounted>
            <ManualPanel products={products} />
          </TabsContent>
        </Tabs>
      </div>
    </AppSidebar>
  );
}

export default Transactions;
