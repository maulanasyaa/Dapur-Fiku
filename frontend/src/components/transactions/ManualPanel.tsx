import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

import type { TransactionType } from '@/types/transaction';
import {
  newTransactionItem,
  type TransactionDraft,
  type TransactionItemDraft,
} from './transactions-form';

/** Label item dinamis mengikuti jenis transaksi. */
const TYPE_ITEM_LABEL: Record<TransactionType, string> = {
  penjualan: 'Nama produk / kue',
  'pembelian-bahan': 'Nama bahan',
  pengeluaran: 'Keterangan pengeluaran',
};

const TYPE_OPTIONS: { value: TransactionType; label: string; hint: string }[] =
  [
    { value: 'penjualan', label: 'Penjualan', hint: 'Jual produk/kue' },
    { value: 'pembelian-bahan', label: 'Beli Bahan', hint: 'Beli stok' },
    { value: 'pengeluaran', label: 'Pengeluaran', hint: 'Biaya lain' },
  ];

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

/** Validasi satu item — hasil per field. */
function itemErrors(item: TransactionItemDraft) {
  const qty = Number(item.quantity);
  const price = Number(item.unitPrice);
  return {
    name: item.itemName.trim() ? '' : 'Nama wajib diisi',
    quantity:
      item.quantity.trim() !== '' && Number.isFinite(qty) && qty > 0
        ? ''
        : 'Jumlah harus lebih dari 0',
    unit: item.unit.trim() ? '' : 'Satuan wajib diisi',
    unitPrice:
      item.unitPrice.trim() !== '' && Number.isFinite(price) && price >= 0
        ? ''
        : 'Harga tidak valid',
  };
}

type FieldKey = 'name' | 'quantity' | 'unit' | 'unitPrice';

export default function ManualPanel() {
  const [type, setType] = useState<TransactionType>('penjualan');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'lunas' | 'menunggu'>('lunas');
  const [items, setItems] = useState<TransactionItemDraft[]>([newTransactionItem()]);

  // Field yang sudah disentuh (blur) → baru tampilkan error-nya
  const [touched, setTouched] = useState<
    Record<string, { category?: boolean } & Partial<Record<FieldKey, boolean>>>
  >({});

  const isSale = type === 'penjualan';

  const total = useMemo(
    () =>
      items.reduce(
        (sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
        0
      ),
    [items]
  );

  const itemErrorMap = useMemo(
    () => new Map(items.map((i) => [i.key, itemErrors(i)])),
    [items]
  );

  const itemsValid = items.every((i) => {
    const e = itemErrors(i);
    return !e.name && !e.quantity && !e.unit && !e.unitPrice;
  });

  const headerValid = !!date && (!isSale || category.trim().length > 0);
  const valid = headerValid && itemsValid;

  const markTouched = (key: string, field: FieldKey) =>
    setTouched((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: true },
    }));

  const markCategoryTouched = () =>
    setTouched((prev) => ({ ...prev, header: { ...prev.header, category: true } }));

  const touchAllItems = () => {
    setTouched((prev) => {
      const next: Record<
        string,
        { category?: boolean } & Partial<Record<FieldKey, boolean>>
      > = { ...prev, header: { ...prev.header, category: true } };
      items.forEach((i) => {
        next[i.key] = { name: true, quantity: true, unit: true, unitPrice: true };
      });
      return next;
    });
  };

  const updateItem = (key: string, patch: Partial<TransactionItemDraft>) =>
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, ...patch } : i))
    );

  function buildDraft(): TransactionDraft | null {
    if (!valid) return null;
    return {
      type,
      date,
      category: isSale ? category : category || type,
      description: description.trim() || undefined,
      customerName: isSale && customerName.trim() ? customerName.trim() : undefined,
      paymentStatus: isSale ? paymentStatus : undefined,
      source: 'manual',
      items: items.map((i) => ({
        key: i.key,
        itemName: i.itemName.trim(),
        quantity: i.quantity,
        unit: i.unit.trim(),
        unitPrice: i.unitPrice,
      })),
    };
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const draft = buildDraft();
    if (!draft) {
      touchAllItems();
      toast.error('Lengkapi data transaksi');
      return;
    }
    // TODO: kirim `draft` ke API (endpoint /api/v1/transactions)
    console.log('TransactionDraft:', draft);
    toast.success('Transaksi disimpan');
    // reset form, jaga date hari ini
    setType('penjualan');
    setCategory('');
    setDescription('');
    setCustomerName('');
    setPaymentStatus('lunas');
    setItems([newTransactionItem()]);
    setTouched({});
  };

  function renderItemError(key: string, field: FieldKey, errorId: string) {
    const err = itemErrorMap.get(key)?.[field];
    const show = !!(touched[key]?.[field] && err);
    if (!show) return null;
    return (
      <p id={errorId} role="alert" className="text-xs text-destructive">
        {err}
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full space-y-4 lg:max-w-3xl"
    >
      {/* Jenis transaksi */}
      <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
        <CardContent className="space-y-4 p-5">
          <fieldset>
            <legend className="mb-2 text-sm font-medium">
              Jenis transaksi
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {TYPE_OPTIONS.map((opt) => {
                const active = type === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setType(opt.value)}
                    className={cn(
                      'rounded-xl border p-3 text-left transition-colors',
                      active
                        ? 'border-primary bg-accent'
                        : 'hover:bg-accent'
                    )}
                  >
                    <span className="block text-sm font-semibold">
                      {opt.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="tx-date">
                Tanggal <span aria-hidden>*</span>
              </Label>
              <Input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bg-card"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tx-category">
                Kategori <span aria-hidden>*</span>
              </Label>
              <Input
                id="tx-category"
                value={category}
                placeholder={isSale ? 'Mis. Kue' : 'Mis. Bahan pokok'}
                aria-invalid={touched.header?.category && isSale && !category.trim()}
                aria-describedby={
                  touched.header?.category && isSale && !category.trim()
                    ? 'tx-category-err'
                    : undefined
                }
                onChange={(e) => setCategory(e.target.value)}
                onBlur={() => isSale && markCategoryTouched()}
                className={cn(
                  'bg-card',
                  touched.header?.category && isSale && !category.trim() && 'border-destructive'
                )}
              />
              {touched.header?.category && isSale && !category.trim() && (
                <p id="tx-category-err" role="alert" className="text-xs text-destructive">
                  Kategori wajib diisi
                </p>
              )}
            </div>
          </div>

          {isSale && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tx-customer">Nama pelanggan</Label>
                <Input
                  id="tx-customer"
                  value={customerName}
                  placeholder="Opsional"
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="bg-card"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tx-status">Status bayar</Label>
                <select
                  id="tx-status"
                  value={paymentStatus}
                  onChange={(e) =>
                    setPaymentStatus(e.target.value as 'lunas' | 'menunggu')
                  }
                  className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                >
                  <option value="lunas">Lunas</option>
                  <option value="menunggu">Menunggu</option>
                </select>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="tx-desc">Keterangan</Label>
            <Input
              id="tx-desc"
              value={description}
              placeholder="Opsional"
              onChange={(e) => setDescription(e.target.value)}
              className="bg-card"
            />
          </div>
        </CardContent>
      </Card>

      {/* Items */}
      <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
        <CardContent className="space-y-4 p-5">
          {items.map((item, idx) => {
            const errs = itemErrorMap.get(item.key)!;
            const touchedItem = touched[item.key] ?? {};
            return (
              <fieldset
                key={item.key}
                className="grid grid-cols-2 gap-3 rounded-xl bg-muted p-4 lg:grid-cols-[minmax(0,1fr)_5rem_5rem_8rem_auto] lg:items-end"
              >
                <legend className="sr-only">Item {idx + 1}</legend>

                <div className="col-span-2 space-y-1.5 lg:col-span-1">
                  <Label htmlFor={`name-${item.key}`}>
                    {TYPE_ITEM_LABEL[type]}
                  </Label>
                  <Input
                    id={`name-${item.key}`}
                    value={item.itemName}
                    placeholder={isSale ? 'Chiffon Pandan' : 'Tepung terigu'}
                    aria-invalid={touchedItem.name && !!errs.name}
                    aria-describedby={
                      touchedItem.name && errs.name ? `name-err-${item.key}` : undefined
                    }
                    onChange={(e) => updateItem(item.key, { itemName: e.target.value })}
                    onBlur={() => markTouched(item.key, 'name')}
                    className={cn('bg-card', touchedItem.name && errs.name && 'border-destructive')}
                  />
                  {renderItemError(item.key, 'name', `name-err-${item.key}`)}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`qty-${item.key}`}>Jumlah</Label>
                  <Input
                    id={`qty-${item.key}`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={item.quantity}
                    aria-invalid={touchedItem.quantity && !!errs.quantity}
                    aria-describedby={
                      touchedItem.quantity && errs.quantity ? `qty-err-${item.key}` : undefined
                    }
                    onChange={(e) => updateItem(item.key, { quantity: e.target.value })}
                    onBlur={() => markTouched(item.key, 'quantity')}
                    className={cn('bg-card', touchedItem.quantity && errs.quantity && 'border-destructive')}
                  />
                  {renderItemError(item.key, 'quantity', `qty-err-${item.key}`)}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`unit-${item.key}`}>Satuan</Label>
                  <Input
                    id={`unit-${item.key}`}
                    value={item.unit}
                    placeholder="mis. pcs, kg"
                    aria-invalid={touchedItem.unit && !!errs.unit}
                    aria-describedby={
                      touchedItem.unit && errs.unit ? `unit-err-${item.key}` : undefined
                    }
                    onChange={(e) => updateItem(item.key, { unit: e.target.value })}
                    onBlur={() => markTouched(item.key, 'unit')}
                    className={cn('bg-card', touchedItem.unit && errs.unit && 'border-destructive')}
                  />
                  {renderItemError(item.key, 'unit', `unit-err-${item.key}`)}
                </div>

                <div className="space-y-1.5 lg:col-span-1">
                  <Label htmlFor={`price-${item.key}`}>Harga satuan</Label>
                  <Input
                    id={`price-${item.key}`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    placeholder="85000"
                    value={item.unitPrice}
                    aria-invalid={touchedItem.unitPrice && !!errs.unitPrice}
                    aria-describedby={
                      touchedItem.unitPrice && errs.unitPrice ? `price-err-${item.key}` : undefined
                    }
                    onChange={(e) => updateItem(item.key, { unitPrice: e.target.value })}
                    onBlur={() => markTouched(item.key, 'unitPrice')}
                    className={cn('bg-card', touchedItem.unitPrice && errs.unitPrice && 'border-destructive')}
                  />
                  {renderItemError(item.key, 'unitPrice', `price-err-${item.key}`)}
                </div>

                {items.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Hapus item ${idx + 1}`}
                    onClick={() =>
                      setItems((p) => p.filter((i) => i.key !== item.key))
                    }
                    className="col-span-2 w-full text-destructive hover:text-destructive lg:col-span-1 lg:w-9"
                  >
                    <Trash2 />
                  </Button>
                )}
              </fieldset>
            );
          })}

          <Button
            type="button"
            variant="outline"
            onClick={() => setItems((p) => [...p, newTransactionItem()])}
            className="w-full rounded-full"
          >
            <Plus />
            Tambah item
          </Button>
        </CardContent>
      </Card>

      <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
        <CardContent className="flex items-center justify-between p-5">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="font-heading text-3xl font-semibold">
            {rupiah.format(total)}
          </span>
        </CardContent>
      </Card>

      <Button
        type="submit"
        size="lg"
        disabled={!valid}
        className="h-14 w-full rounded-full text-base font-semibold lg:ml-auto lg:flex lg:w-64"
      >
        Simpan transaksi
      </Button>
    </form>
  );
}
