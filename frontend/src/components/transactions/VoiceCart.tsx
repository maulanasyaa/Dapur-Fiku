import { useEffect, useMemo } from 'react';
import { Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useIngredients } from '@/providers/IngredientsContext';
import { useHppMenu } from '@/hooks/useHppMenu';
import type { TransactionType } from '@/types/transaction';
import {
  type TransactionItemDraft,
  type VoiceCartItem,
} from './transactions-form';

const TYPE_META: { value: TransactionType; label: string }[] = [
  { value: 'penjualan', label: 'Penjualan' },
  { value: 'pembelian-bahan', label: 'Beli Bahan' },
  { value: 'pengeluaran', label: 'Pengeluaran' },
];

interface VoiceCartProps {
  items: VoiceCartItem[];
  submitting: boolean;
  onPatchItem: (key: string, patch: Partial<VoiceCartItem>) => void;
  onRemoveItem: (key: string) => void;
  onClear: () => void;
  onSubmit: () => void;
}

export function VoiceCart({
  items,
  submitting,
  onPatchItem,
  onRemoveItem,
  onClear,
  onSubmit,
}: VoiceCartProps) {
  const { ingredients, isLoading: loadingIngredients } = useIngredients();
  const { products, isLoading: loadingProducts } = useHppMenu();

  // Auto-match nama bahan ke daftar bahan (hasil AI).
  useEffect(() => {
    items.forEach((item) => {
      if (item.type !== 'pembelian-bahan') return;
      if (item.ingredientId || !item.itemName.trim()) return;
      const name = item.itemName.trim().toLowerCase();
      const match =
        ingredients.find((i) => i.name.toLowerCase() === name) ??
        ingredients.find(
          (i) =>
            i.name.toLowerCase().includes(name) ||
            name.includes(i.name.toLowerCase())
        );
      if (match) onPatchItem(item.key, { ingredientId: match.id });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, ingredients]);

  // Auto-fill harga jual & satuan dari produk menu (hasil AI / pilihan).
  // Nama item dibakukan ke nama produk PERSIS agar konsisten dengan menu.
  useEffect(() => {
    items.forEach((item) => {
      if (item.type !== 'penjualan') return;
      const name = item.itemName.trim().toLowerCase();
      if (!name) return;
      const product =
        products.find((p) => p.name.toLowerCase() === name) ??
        products.find(
          (p) =>
            p.name.toLowerCase().includes(name) ||
            name.includes(p.name.toLowerCase())
        );
      if (!product) return;
      const patch: Partial<TransactionItemDraft> = {};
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

  const isPositive = net >= 0;

  const rupiah = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  });

  return (
    <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-xl font-semibold">Draf Transaksi</h2>
          {items.length > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={onClear}>
              Bersihkan
            </Button>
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
                    return (
                      <li key={item.key} className="rounded-xl bg-muted p-3">
                        <div className="space-y-2">
                          {isPurchase ? (
                            <div className="space-y-1">
                              <Label className="text-xs">Bahan</Label>
                              <select
                                value={item.ingredientId}
                                onChange={(e) =>
                                  onPatchItem(item.key, {
                                    ingredientId: e.target.value,
                                  })
                                }
                                className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm"
                              >
                                <option value="">
                                  {loadingIngredients ? 'Memuat...' : 'Pilih bahan'}
                                </option>
                                {ingredients.map((i) => (
                                  <option key={i.id} value={i.id}>
                                    {i.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : isSale ? (
                            <div className="space-y-1">
                              <Label className="text-xs">Produk</Label>
                              <select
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
                                className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm"
                              >
                                <option value="">
                                  {loadingProducts ? 'Memuat...' : 'Pilih produk'}
                                </option>
                                {products.map((p) => (
                                  <option key={p.id} value={p.name}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                              {item.itemName.trim() && !product && (
                                <p className="text-xs font-medium text-destructive">
                                  Nama produk harus persis sesuai menu (mis.
                                  “Ayam Goreng”).
                                </p>
                              )}
                            </div>
                          ) : (
                            <Input
                              value={item.itemName}
                              placeholder="Nama item"
                              onChange={(e) =>
                                onPatchItem(item.key, {
                                  itemName: e.target.value,
                                })
                              }
                              className="h-9 bg-card"
                            />
                          )}

                          <div className="grid grid-cols-[4rem_1fr_1fr_auto] items-end gap-2">
                            <div className="space-y-1">
                              <Label className="text-xs">Jumlah</Label>
                              <Input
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
                                className="h-9 bg-card"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Satuan</Label>
                              <Input
                                value={
                                  isPurchase
                                    ? (ingredient?.unit ?? '')
                                    : isSale
                                      ? (product?.recipe?.yieldUnit ?? item.unit)
                                      : item.unit
                                }
                                readOnly={isPurchase}
                                placeholder={isPurchase ? 'Otomatis' : 'pcs'}
                                onChange={(e) =>
                                  onPatchItem(item.key, {
                                    unit: e.target.value,
                                  })
                                }
                                className="h-9 bg-card"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Harga satuan</Label>
                              <Input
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
                                className="h-9 bg-card"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Hapus item"
                              onClick={() => onRemoveItem(item.key)}
                              className="size-9 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>

                          {isSale && (
                            <Input
                              value={item.customerName ?? ''}
                              placeholder="Nama pelanggan (opsional)"
                              maxLength={100}
                              onChange={(e) =>
                                onPatchItem(item.key, {
                                  customerName: e.target.value,
                                })
                              }
                              className="h-8 bg-card text-xs"
                            />
                          )}

                          <Input
                            value={item.note}
                            placeholder="Keterangan (opsional)"
                            maxLength={500}
                            onChange={(e) =>
                              onPatchItem(item.key, { note: e.target.value })
                            }
                            className="h-8 bg-card text-xs"
                          />

                          <div className="flex items-center justify-between border-t pt-2 text-xs">
                            <span className="text-muted-foreground">Subtotal</span>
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
          type="button"
          size="lg"
          disabled={items.length === 0 || submitting}
          onClick={onSubmit}
          className="h-12 w-full rounded-full text-base font-semibold"
        >
          {submitting ? 'Menyimpan...' : 'Simpan Transaksi'}
        </Button>
      </CardContent>
    </Card>
  );
}
