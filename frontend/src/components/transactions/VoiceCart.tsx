import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useIngredients } from '@/providers/IngredientsContext';
import type { Product } from '@/types/hpp-menu';
import type { TransactionType } from '@/types/transaction';
import { cn } from '@/lib/utils';
import type { VoiceCartItem } from './transactions-form';

const TYPE_META: { value: TransactionType; label: string }[] = [
  { value: 'penjualan', label: 'Penjualan' },
  { value: 'pembelian-bahan', label: 'Beli Bahan' },
  { value: 'pengeluaran', label: 'Pengeluaran' },
];

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

/** Cocokkan nama hanya jika exact atau kandidat partial-nya tunggal. */
function findUniqueMatch<T extends { name: string }>(
  items: T[],
  rawName: string
): T | undefined {
  const name = rawName.trim().toLowerCase();
  if (!name) return undefined;
  const exact = items.find((item) => item.name.toLowerCase() === name);
  if (exact) return exact;
  if (name.length < 3) return undefined;
  const partial = items.filter((item) => {
    const itemName = item.name.toLowerCase();
    return itemName.includes(name) || name.includes(itemName);
  });
  return partial.length === 1 ? partial[0] : undefined;
}

type FieldKey = 'name' | 'quantity' | 'unitPrice';

interface ItemErrors {
  name: string;
  quantity: string;
  unitPrice: string;
}

function getItemErrors(
  item: VoiceCartItem,
  product: Product | undefined
): ItemErrors {
  const qty = Number(item.quantity);
  const price = Number(item.unitPrice);
  const isPurchase = item.type === 'pembelian-bahan';
  const isSale = item.type === 'penjualan';

  const name = isPurchase
    ? !item.ingredientId && 'Pilih bahan'
    : isSale
      ? !product && 'Pilih produk dari daftar menu'
      : !item.itemName.trim() && 'Nama item wajib diisi';

  return {
    name: name || '',
    quantity:
      item.quantity.trim() !== '' && Number.isFinite(qty) && qty > 0
        ? ''
        : 'Jumlah harus lebih dari 0',
    unitPrice:
      item.unitPrice.trim() !== '' && Number.isFinite(price) && price >= 0
        ? ''
        : 'Harga tidak valid',
  };
}

interface VoiceCartProps {
  items: VoiceCartItem[];
  products: Product[];
  productsLoading?: boolean;
  date: string;
  onDateChange: (value: string) => void;
  submitting: boolean;
  onPatchItem: (key: string, patch: Partial<VoiceCartItem>) => void;
  onRemoveItem: (key: string) => void;
  onClear: () => void;
  onSubmit: () => void;
}

export function VoiceCart({
  items,
  products,
  productsLoading = false,
  date,
  onDateChange,
  submitting,
  onPatchItem,
  onRemoveItem,
  onClear,
  onSubmit,
}: VoiceCartProps) {
  const { ingredients, isLoading: loadingIngredients } = useIngredients();
  const [touched, setTouched] = useState<
    Record<string, Partial<Record<FieldKey, boolean>>>
  >({});
  const [dateTouched, setDateTouched] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Auto-match nama bahan ke daftar bahan (hasil AI).
  useEffect(() => {
    items.forEach((item) => {
      if (item.type !== 'pembelian-bahan') return;
      if (item.ingredientId || !item.itemName.trim()) return;
      const match = findUniqueMatch(ingredients, item.itemName);
      if (match) onPatchItem(item.key, { ingredientId: match.id });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, ingredients]);

  // Auto-fill harga jual & satuan dari produk menu (hasil AI / pilihan).
  // Nama item dibakukan ke nama produk PERSIS agar konsisten dengan menu.
  useEffect(() => {
    items.forEach((item) => {
      if (item.type !== 'penjualan') return;
      if (!item.itemName.trim()) return;
      const product = findUniqueMatch(products, item.itemName);
      if (!product) return;
      const patch: Partial<VoiceCartItem> = {};
      if (item.itemName !== product.name) patch.itemName = product.name;
      if (item.unitPrice === '') patch.unitPrice = String(product.price);
      if (item.unit === '') patch.unit = product.recipe?.yieldUnit ?? '';
      if (Object.keys(patch).length > 0) onPatchItem(item.key, patch);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, products]);

  const groups = useMemo(
    () =>
      TYPE_META.map((meta) => ({
        ...meta,
        rows: items.filter((item) => item.type === meta.value),
        subtotal: items
          .filter((item) => item.type === meta.value)
          .reduce(
            (sum, i) =>
              sum + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
            0
          ),
      })).filter((group) => group.rows.length > 0),
    [items]
  );

  const net = useMemo(
    () =>
      items.reduce((sum, i) => {
        const amount = (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0);
        return i.type === 'penjualan' ? sum + amount : sum - amount;
      }, 0),
    [items]
  );

  const itemErrorMap = useMemo(
    () =>
      new Map(
        items.map((item) => [
          item.key,
          getItemErrors(
            item,
            item.type === 'penjualan'
              ? products.find((p) => p.name === item.itemName)
              : undefined
          ),
        ])
      ),
    [items, products]
  );

  const hasErrors = items.some((item) => {
    const errors = itemErrorMap.get(item.key);
    return Boolean(errors?.name || errors?.quantity || errors?.unitPrice);
  });

  const isPositive = net >= 0;

  const markTouched = (key: string, field: FieldKey) =>
    setTouched((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: true },
    }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!date) {
      setDateTouched(true);
      toast.error('Tanggal transaksi wajib diisi');
      window.setTimeout(() => {
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus();
      }, 0);
      return;
    }
    if (hasErrors) {
      setTouched(
        Object.fromEntries(
          items.map((item) => [
            item.key,
            { name: true, quantity: true, unitPrice: true },
          ])
        )
      );
      toast.error('Lengkapi item yang ditandai');
      window.setTimeout(() => {
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus();
      }, 0);
      return;
    }
    onSubmit();
  };

  return (
    <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
      <CardContent className="p-5">
        <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-xl font-semibold">Draf Transaksi</h2>
            {items.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setClearOpen(true)}
                className="h-11 px-3 text-xs lg:h-8"
              >
                Bersihkan
              </Button>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="voice-date" className="text-xs">
              Tanggal transaksi
            </Label>
            <Input
              id="voice-date"
              type="date"
              value={date}
              onChange={(e) => onDateChange(e.target.value)}
              onBlur={() => setDateTouched(true)}
              aria-invalid={dateTouched && !date}
              aria-describedby={
                dateTouched && !date ? 'voice-date-err' : undefined
              }
              className={cn(
                'h-11 bg-card lg:h-10',
                dateTouched && !date && 'border-destructive'
              )}
            />
            {dateTouched && !date && (
              <p
                id="voice-date-err"
                role="alert"
                className="text-xs text-destructive"
              >
                Tanggal wajib diisi
              </p>
            )}
          </div>

          {items.length === 0 ? (
            <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
              Belum ada item. Rekam lewat mikrofon, item akan masuk ke sini.
            </p>
          ) : (
            <ul className="space-y-4">
              {groups.map((group) => (
                <li key={group.value} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-primary">
                      {group.label}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {group.rows.length} item
                    </span>
                    <span
                      className={`ml-auto text-sm font-semibold tabular-nums ${
                        group.value === 'penjualan'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {group.value === 'penjualan' ? '+' : '−'}
                      {rupiah.format(group.subtotal)}
                    </span>
                  </div>

                  <ul className="space-y-3">
                    {group.rows.map((item) => {
                      const isPurchase = item.type === 'pembelian-bahan';
                      const isSale = item.type === 'penjualan';
                      const ingredient = isPurchase
                        ? ingredients.find((i) => i.id === item.ingredientId)
                        : undefined;
                      const product = isSale
                        ? products.find((p) => p.name === item.itemName)
                        : undefined;
                      const errors = itemErrorMap.get(item.key)!;
                      const touchedItem = touched[item.key] ?? {};
                      const showNameError = Boolean(
                        errors.name &&
                          (touchedItem.name ||
                            (isSale && item.itemName.trim()))
                      );
                      const showQtyError = Boolean(
                        touchedItem.quantity && errors.quantity
                      );
                      const showPriceError = Boolean(
                        touchedItem.unitPrice && errors.unitPrice
                      );

                      return (
                        <li key={item.key} className="rounded-xl bg-muted p-3">
                          <div className="space-y-2">
                            <div className="space-y-1.5">
                              <Label
                                htmlFor={`voice-name-${item.key}`}
                                className="text-xs"
                              >
                                {isPurchase
                                  ? 'Bahan'
                                  : isSale
                                    ? 'Produk'
                                    : 'Nama item'}
                              </Label>
                              {isPurchase ? (
                                <select
                                  id={`voice-name-${item.key}`}
                                  value={item.ingredientId ?? ''}
                                  onChange={(e) =>
                                    onPatchItem(item.key, {
                                      ingredientId: e.target.value,
                                    })
                                  }
                                  onBlur={() => markTouched(item.key, 'name')}
                                  aria-invalid={showNameError}
                                  aria-describedby={
                                    showNameError
                                      ? `voice-name-err-${item.key}`
                                      : undefined
                                  }
                                  className={cn(
                                    'h-11 w-full rounded-md border border-input bg-card px-3 text-sm lg:h-10',
                                    showNameError && 'border-destructive'
                                  )}
                                >
                                  <option value="">
                                    {loadingIngredients
                                      ? 'Memuat...'
                                      : 'Pilih bahan'}
                                  </option>
                                  {ingredients.map((i) => (
                                    <option key={i.id} value={i.id}>
                                      {i.name}
                                    </option>
                                  ))}
                                </select>
                              ) : isSale ? (
                                <select
                                  id={`voice-name-${item.key}`}
                                  value={product?.name ?? ''}
                                  onChange={(e) => {
                                    const chosen = products.find(
                                      (p) => p.name === e.target.value
                                    );
                                    if (chosen) {
                                      onPatchItem(item.key, {
                                        itemName: chosen.name,
                                        unitPrice: String(chosen.price),
                                        unit: chosen.recipe?.yieldUnit ?? '',
                                      });
                                    }
                                  }}
                                  onBlur={() => markTouched(item.key, 'name')}
                                  aria-invalid={showNameError}
                                  aria-describedby={
                                    showNameError
                                      ? `voice-name-err-${item.key}`
                                      : undefined
                                  }
                                  className={cn(
                                    'h-11 w-full rounded-md border border-input bg-card px-3 text-sm lg:h-10',
                                    showNameError && 'border-destructive'
                                  )}
                                >
                                  <option value="">
                                    {productsLoading
                                      ? 'Memuat...'
                                      : 'Pilih produk'}
                                  </option>
                                  {products.map((p) => (
                                    <option key={p.id} value={p.name}>
                                      {p.name}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <Input
                                  id={`voice-name-${item.key}`}
                                  value={item.itemName}
                                  placeholder="Nama item"
                                  onChange={(e) =>
                                    onPatchItem(item.key, {
                                      itemName: e.target.value,
                                    })
                                  }
                                  onBlur={() => markTouched(item.key, 'name')}
                                  aria-invalid={showNameError}
                                  aria-describedby={
                                    showNameError
                                      ? `voice-name-err-${item.key}`
                                      : undefined
                                  }
                                  className={cn(
                                    'h-11 bg-card lg:h-10',
                                    showNameError && 'border-destructive'
                                  )}
                                />
                              )}
                              {showNameError && (
                                <p
                                  id={`voice-name-err-${item.key}`}
                                  role="alert"
                                  className="text-xs text-destructive"
                                >
                                  {errors.name}
                                </p>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-3 lg:grid-cols-[5rem_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
                              <div className="space-y-1.5">
                                <Label
                                  htmlFor={`voice-qty-${item.key}`}
                                  className="text-xs"
                                >
                                  Jumlah
                                </Label>
                                <Input
                                  id={`voice-qty-${item.key}`}
                                  type="number"
                                  inputMode="decimal"
                                  min="0.01"
                                  step="0.01"
                                  value={item.quantity}
                                  onChange={(e) =>
                                    onPatchItem(item.key, {
                                      quantity: e.target.value,
                                    })
                                  }
                                  onBlur={() =>
                                    markTouched(item.key, 'quantity')
                                  }
                                  aria-invalid={showQtyError}
                                  aria-describedby={
                                    showQtyError
                                      ? `voice-qty-err-${item.key}`
                                      : undefined
                                  }
                                  className={cn(
                                    'h-11 bg-card lg:h-10',
                                    showQtyError && 'border-destructive'
                                  )}
                                />
                                {showQtyError && (
                                  <p
                                    id={`voice-qty-err-${item.key}`}
                                    role="alert"
                                    className="text-xs text-destructive"
                                  >
                                    {errors.quantity}
                                  </p>
                                )}
                              </div>

                              <div className="space-y-1.5">
                                <Label
                                  htmlFor={`voice-unit-${item.key}`}
                                  className="text-xs"
                                >
                                  Satuan
                                </Label>
                                <Input
                                  id={`voice-unit-${item.key}`}
                                  value={
                                    isPurchase
                                      ? (ingredient?.unit ?? '')
                                      : item.unit
                                  }
                                  readOnly={isPurchase}
                                  placeholder={
                                    isPurchase ? 'Otomatis' : 'mis. pcs, kg'
                                  }
                                  onChange={(e) =>
                                    onPatchItem(item.key, {
                                      unit: e.target.value,
                                    })
                                  }
                                  className="h-11 bg-card lg:h-10"
                                />
                              </div>

                              <div className="col-span-2 space-y-1.5 lg:col-span-1">
                                <Label
                                  htmlFor={`voice-price-${item.key}`}
                                  className="text-xs"
                                >
                                  Harga satuan
                                </Label>
                                <Input
                                  id={`voice-price-${item.key}`}
                                  type="number"
                                  inputMode="decimal"
                                  min={0}
                                  step="0.01"
                                  value={item.unitPrice}
                                  onChange={(e) =>
                                    onPatchItem(item.key, {
                                      unitPrice: e.target.value,
                                    })
                                  }
                                  onBlur={() =>
                                    markTouched(item.key, 'unitPrice')
                                  }
                                  aria-invalid={showPriceError}
                                  aria-describedby={
                                    showPriceError
                                      ? `voice-price-err-${item.key}`
                                      : undefined
                                  }
                                  className={cn(
                                    'h-11 bg-card lg:h-10',
                                    showPriceError && 'border-destructive'
                                  )}
                                />
                                {showPriceError && (
                                  <p
                                    id={`voice-price-err-${item.key}`}
                                    role="alert"
                                    className="text-xs text-destructive"
                                  >
                                    {errors.unitPrice}
                                  </p>
                                )}
                              </div>

                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Hapus item"
                                onClick={() => onRemoveItem(item.key)}
                                className="col-span-2 h-11 w-full gap-2 text-destructive hover:text-destructive lg:col-span-1 lg:h-9 lg:w-9 lg:px-0"
                              >
                                <Trash2 className="size-4" aria-hidden />
                                <span className="lg:hidden">Hapus item</span>
                              </Button>
                            </div>

                            <div
                              className={cn(
                                'grid gap-3',
                                isSale && 'sm:grid-cols-2'
                              )}
                            >
                              {isSale && (
                                <div className="space-y-1.5">
                                  <Label
                                    htmlFor={`voice-customer-${item.key}`}
                                    className="text-xs"
                                  >
                                    Nama pelanggan
                                  </Label>
                                  <Input
                                    id={`voice-customer-${item.key}`}
                                    value={item.customerName ?? ''}
                                    placeholder="Opsional"
                                    maxLength={100}
                                    onChange={(e) =>
                                      onPatchItem(item.key, {
                                        customerName: e.target.value,
                                      })
                                    }
                                    className="h-11 bg-card lg:h-10"
                                  />
                                </div>
                              )}
                              <div className="space-y-1.5">
                                <Label
                                  htmlFor={`voice-note-${item.key}`}
                                  className="text-xs"
                                >
                                  Keterangan item
                                </Label>
                                <Input
                                  id={`voice-note-${item.key}`}
                                  value={item.note}
                                  placeholder="Opsional"
                                  maxLength={500}
                                  onChange={(e) =>
                                    onPatchItem(item.key, {
                                      note: e.target.value,
                                    })
                                  }
                                  className="h-11 bg-card lg:h-10"
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between border-t pt-2 text-xs">
                              <span className="text-muted-foreground">
                                Subtotal
                              </span>
                              <span className="font-semibold tabular-nums">
                                {rupiah.format(
                                  (Number(item.quantity) || 0) *
                                    (Number(item.unitPrice) || 0)
                                )}
                              </span>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between border-t pt-3">
            <span className="text-sm text-muted-foreground">
              {groups.length > 1 ? 'Selisih (pemasukan − biaya)' : 'Selisih'}
            </span>
            <span
              className={`font-heading text-2xl font-semibold tabular-nums ${
                isPositive
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {isPositive ? '+' : '−'}
              {rupiah.format(Math.abs(net))}
            </span>
          </div>

          <p className="text-xs text-muted-foreground">
            Item dengan jenis berbeda akan disimpan sebagai transaksi terpisah.
          </p>

          <Button
            type="submit"
            size="lg"
            disabled={items.length === 0 || submitting}
            className="h-12 w-full rounded-full text-base font-semibold"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Transaksi'}
          </Button>
        </form>

        <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>Kosongkan draf?</AlertDialogTitle>
              <AlertDialogDescription>
                Semua item di draf transaksi akan dihapus. Tindakan ini tidak
                dapat dibatalkan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="h-11 sm:h-9">
                Batal
              </AlertDialogCancel>
              <AlertDialogAction
                type="button"
                variant="destructive"
                className="h-11 sm:h-9"
                onClick={() => {
                  onClear();
                  setClearOpen(false);
                }}
              >
                Kosongkan
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
