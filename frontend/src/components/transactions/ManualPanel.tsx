import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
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

export default function ManualPanel() {
  const [type, setType] = useState<TransactionType>('penjualan');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'lunas' | 'menunggu'>('lunas');
  const [items, setItems] = useState<TransactionItemDraft[]>([newTransactionItem()]);

  const isSale = type === 'penjualan';

  const total = useMemo(
    () =>
      items.reduce(
        (sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
        0
      ),
    [items]
  );

  const itemsValid = items.every(
    (i) =>
      i.itemName.trim() &&
      Number(i.quantity) > 0 &&
      i.unit.trim() &&
      Number(i.unitPrice) >= 0
  );
  const valid = date && itemsValid && (!isSale || category.trim());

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
      ...(isSale && { customerName: customerName.trim() || undefined, paymentStatus }),
      items: items.map((i) => ({
        key: i.key,
        itemName: i.itemName.trim(),
        quantity: i.quantity,
        unit: i.unit.trim(),
        unitPrice: i.unitPrice,
      })),
    };
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const draft = buildDraft();
    if (!draft) {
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
  };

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
                onChange={(e) => setCategory(e.target.value)}
                className="bg-card"
              />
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
          {items.map((item, idx) => (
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
                  onChange={(e) => updateItem(item.key, { itemName: e.target.value })}
                  className="bg-card"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`qty-${item.key}`}>Jumlah</Label>
                <Input
                  id={`qty-${item.key}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={item.quantity}
                  onChange={(e) => updateItem(item.key, { quantity: e.target.value })}
                  className="bg-card"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`unit-${item.key}`}>Satuan</Label>
                <Input
                  id={`unit-${item.key}`}
                  value={item.unit}
                  placeholder="mis. pcs, kg"
                  onChange={(e) => updateItem(item.key, { unit: e.target.value })}
                  className="bg-card"
                />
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
                  onChange={(e) => updateItem(item.key, { unitPrice: e.target.value })}
                  className="bg-card"
                />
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
          ))}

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
