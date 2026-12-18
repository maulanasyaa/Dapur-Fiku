import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useIngredients } from '@/providers/IngredientsContext';

import type { Product } from '@/types/hpp-menu';
import type {
  TransactionDetailData,
  TransactionType,
} from '@/types/transaction';
import {
  createUid,
  DEFAULT_CATEGORY,
  newTransactionItem,
  todayLocalDate,
  type TransactionDraft,
  type TransactionItemDraft,
} from './transactions-form';

/** Label item dinamis mengikuti jenis transaksi. */
const TYPE_ITEM_LABEL: Record<TransactionType, string> = {
  penjualan: 'Nama produk',
  'pembelian-bahan': 'Nama bahan',
  pengeluaran: 'Keterangan pengeluaran',
};

const TYPE_OPTIONS: { value: TransactionType; label: string; hint: string }[] =
  [
    { value: 'penjualan', label: 'Penjualan', hint: 'Jual produk' },
    { value: 'pembelian-bahan', label: 'Beli Bahan', hint: 'Beli stok' },
    { value: 'pengeluaran', label: 'Pengeluaran', hint: 'Biaya lain' },
  ];

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const MAX_ITEMS = 50; // sama dengan batas backend

/** Validasi satu item — hasil per field. */
function itemErrors(item: TransactionItemDraft, isPurchase: boolean) {
  const qty = Number(item.quantity);
  const price = Number(item.unitPrice);
  // Pembelian: cukup pilih bahan; nama & satuan diisi backend.
  const nameError = isPurchase
    ? !item.ingredientId && 'Pilih bahan'
    : !item.itemName.trim() && 'Nama wajib diisi';
  return {
    name: nameError || '',
    quantity:
      item.quantity.trim() !== '' && Number.isFinite(qty) && qty > 0
        ? ''
        : 'Jumlah harus lebih dari 0',
    unit: isPurchase || item.unit.trim() ? '' : 'Satuan wajib diisi',
    unitPrice:
      item.unitPrice.trim() !== '' && Number.isFinite(price) && price >= 0
        ? ''
        : 'Harga tidak valid',
  };
}

type FieldKey = 'name' | 'quantity' | 'unit' | 'unitPrice';

/** Isi form dari transaksi tersimpan (mode edit). */
function toItemDrafts(
  transaction: TransactionDetailData
): TransactionItemDraft[] {
  return transaction.items.map((item) => ({
    ...newTransactionItem(),
    ingredientId: item.ingredientId ?? undefined,
    itemName: item.itemName,
    quantity: String(item.quantity),
    unit: item.unit,
    unitPrice: String(item.unitPrice),
    note: item.note ?? '',
  }));
}

interface ManualPanelProps {
  /** Diisi untuk mengubah transaksi; kosong untuk mencatat baru. */
  transaction?: TransactionDetailData;
  /** Draf dari AI (suara) untuk mengisi form transaksi baru. */
  initialDraft?: TransactionDraft;
  /** Daftar produk untuk saran nama penjualan (opsional). */
  products?: Product[];
  onSaved?: () => void;
}

export default function ManualPanel({
  transaction,
  initialDraft,
  products,
  onSaved,
}: ManualPanelProps) {
  const [type, setType] = useState<TransactionType>(
    transaction?.type ?? initialDraft?.type ?? 'penjualan'
  );
  const [date, setDate] = useState(
    () => transaction?.date ?? initialDraft?.date ?? todayLocalDate()
  );
  const [category, setCategory] = useState(
    transaction?.category ?? initialDraft?.category ?? DEFAULT_CATEGORY.penjualan
  );
  const [description, setDescription] = useState(
    transaction?.description ?? initialDraft?.description ?? ''
  );
  const [customerName, setCustomerName] = useState(
    transaction?.customerName ??
      (initialDraft?.type === 'penjualan' ? (initialDraft.customerName ?? '') : '')
  );
  const [paymentStatus, setPaymentStatus] = useState<'lunas' | 'menunggu'>(
    transaction?.paymentStatus ?? initialDraft?.paymentStatus ?? 'lunas'
  );
  const [items, setItems] = useState<TransactionItemDraft[]>(() =>
    transaction
      ? toItemDrafts(transaction)
      : initialDraft
        ? initialDraft.items.map((item) => ({ ...newTransactionItem(), ...item }))
        : [newTransactionItem()]
  );

  // Field yang sudah disentuh (blur) → baru tampilkan error-nya
  const [touched, setTouched] = useState<
    Record<
      string,
      { category?: boolean; date?: boolean } & Partial<Record<FieldKey, boolean>>
    >
  >({});

  // Tetap sama saat dicoba ulang, agar backend tidak menyimpan dua kali.
  const [requestId, setRequestId] = useState(createUid);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const {
    ingredients,
    isLoading: loadingIngredients,
    error: ingredientsError,
  } = useIngredients();

  const isSale = type === 'penjualan';
  const isPurchase = type === 'pembelian-bahan';

  const total = useMemo(
    () =>
      items.reduce(
        (sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
        0
      ),
    [items]
  );

  const itemErrorMap = useMemo(
    () => new Map(items.map((i) => [i.key, itemErrors(i, isPurchase)])),
    [items, isPurchase]
  );

  const itemsValid = items.every((i) => {
    const e = itemErrors(i, isPurchase);
    return !e.name && !e.quantity && !e.unit && !e.unitPrice;
  });

  // Dari suara/AI: cocokkan nama bahan ke daftar bahan yang ada.
  useEffect(() => {
    if (!initialDraft || type !== 'pembelian-bahan' || loadingIngredients) return;
    // Sinkronisasi draf awal dengan daftar bahan yang baru selesai dimuat.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems((prev) =>
      prev.map((item) => {
        if (item.ingredientId || !item.itemName.trim()) return item;
        const name = item.itemName.trim().toLowerCase();
        const exact = ingredients.find((i) => i.name.toLowerCase() === name);
        const partial =
          name.length >= 3
            ? ingredients.filter(
                (i) =>
                  i.name.toLowerCase().includes(name) ||
                  name.includes(i.name.toLowerCase())
              )
            : [];
        const match = exact ?? (partial.length === 1 ? partial[0] : undefined);
        return match ? { ...item, ingredientId: match.id } : item;
      })
    );
    // Hanya untuk draf awal; setelah user memilih, effect tidak mengubah lagi.
  }, [initialDraft, type, ingredients, loadingIngredients]);

  const headerValid = !!date && category.trim().length > 0;
  const valid = headerValid && itemsValid;

  const markTouched = (key: string, field: FieldKey) =>
    setTouched((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: true },
    }));

  const markHeaderTouched = (field: 'category' | 'date') =>
    setTouched((prev) => ({
      ...prev,
      header: { ...prev.header, [field]: true },
    }));

  const touchAllItems = () => {
    setTouched((prev) => {
      const next: Record<
        string,
        { category?: boolean; date?: boolean } & Partial<Record<FieldKey, boolean>>
      > = {
        ...prev,
        header: { ...prev.header, category: true, date: true },
      };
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

  const handleItemNameChange = (key: string, value: string) =>
    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item;
        const next = { ...item, itemName: value };
        if (isSale && products) {
          const product = products.find(
            (p) => p.name.toLowerCase() === value.trim().toLowerCase()
          );
          if (product) {
            next.itemName = product.name;
            if (!next.unit.trim()) next.unit = product.recipe?.yieldUnit ?? '';
            if (!next.unitPrice.trim()) next.unitPrice = String(product.price);
          }
        }
        return next;
      })
    );

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    // Kategori ikut ganti hanya jika masih default/kosong (bukan editan user).
    setCategory((prev) =>
      prev === '' || Object.values(DEFAULT_CATEGORY).includes(prev)
        ? DEFAULT_CATEGORY[next]
        : prev
    );
  };

  function buildDraft(): TransactionDraft | null {
    if (!valid) return null;
    return {
      type,
      date,
      category: category.trim(),
      description: description.trim() || undefined,
      customerName: isSale && customerName.trim() ? customerName.trim() : undefined,
      paymentStatus: isSale ? paymentStatus : undefined,
      source: initialDraft?.source ?? 'manual',
      items: items.map((i) => ({
        key: i.key,
        ingredientId: i.ingredientId,
        itemName: i.itemName.trim(),
        quantity: i.quantity.trim(),
        unit: i.unit.trim(),
        unitPrice: i.unitPrice.trim(),
        note: i.note ?? '',
      })),
    };
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const draft = buildDraft();
    if (!draft) {
      touchAllItems();
      toast.error('Lengkapi data transaksi');
      window.setTimeout(() => {
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus();
      }, 0);
      return;
    }
    const body = {
      ...draft,
      items: draft.items.map((i) => ({
        ...i,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice),
      })),
    };
    setSubmitting(true);
    try {
      if (transaction) {
        await api.put(`/transactions/${transaction.id}`, {
          ...body,
          updatedAt: transaction.updatedAt,
        });
        toast.success('Perubahan disimpan');
        onSaved?.();
        return;
      }
      await api.post('/transactions', { ...body, requestId });
      toast.success('Transaksi disimpan');
      // Reset ke kondisi awal: tanggal hari ini, kategori default, item kosong.
      setType('penjualan');
      setDate(todayLocalDate());
      setCategory(DEFAULT_CATEGORY.penjualan);
      setDescription('');
      setCustomerName('');
      setPaymentStatus('lunas');
      setItems([newTransactionItem()]);
      setTouched({});
      setRequestId(createUid());
    } catch (error) {
      // Isian dibiarkan agar bisa langsung dicoba lagi.
      toast.error(
        error instanceof Error ? error.message : 'Gagal menyimpan transaksi'
      );
    } finally {
      setSubmitting(false);
    }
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
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      className="mx-auto w-full space-y-4 lg:max-w-3xl"
    >
      {isSale && products && products.length > 0 && (
        <datalist id="manual-product-options">
          {products.map((product) => (
            <option key={product.id} value={product.name} />
          ))}
        </datalist>
      )}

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
                    // Jenis tidak bisa diubah saat edit.
                    disabled={!!transaction && !active}
                    onClick={() => handleTypeChange(opt.value)}
                    className={cn(
                      'rounded-xl border p-3 text-left transition-colors',
                      active
                        ? 'border-primary bg-accent'
                        : 'hover:bg-accent disabled:pointer-events-none disabled:opacity-50'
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
                onBlur={() => markHeaderTouched('date')}
                aria-invalid={touched.header?.date && !date}
                aria-describedby={
                  touched.header?.date && !date ? 'tx-date-err' : undefined
                }
                className={cn(
                  'h-11 bg-card lg:h-10',
                  touched.header?.date && !date && 'border-destructive'
                )}
              />
              {touched.header?.date && !date && (
                <p id="tx-date-err" role="alert" className="text-xs text-destructive">
                  Tanggal wajib diisi
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tx-category">
                Kategori <span aria-hidden>*</span>
              </Label>
              <Input
                id="tx-category"
                value={category}
                maxLength={50}
                placeholder={isSale ? 'Mis. Makanan' : 'Mis. Bahan baku'}
                aria-invalid={touched.header?.category && !category.trim()}
                aria-describedby={
                  touched.header?.category && !category.trim()
                    ? 'tx-category-err'
                    : undefined
                }
                onChange={(e) => setCategory(e.target.value)}
                onBlur={() => markHeaderTouched('category')}
                className={cn(
                  'h-11 bg-card lg:h-10',
                  touched.header?.category && !category.trim() && 'border-destructive'
                )}
              />
              {touched.header?.category && !category.trim() && (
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
                  maxLength={100}
                  placeholder="Opsional"
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="h-11 bg-card lg:h-10"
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
                  className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm lg:h-10"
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
              maxLength={500}
              placeholder="Opsional"
              onChange={(e) => setDescription(e.target.value)}
              className="h-11 bg-card lg:h-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Items */}
      <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
        <CardContent className="space-y-4 p-5">
          {isPurchase && !loadingIngredients && ingredients.length === 0 && (
            <p role="alert" className="text-sm text-muted-foreground">
              {ingredientsError ?? 'Belum ada bahan baku.'}{' '}
              <Link to="/ingredient-stock" className="text-primary underline">
                Buka Bahan Baku &amp; Stok
              </Link>
            </p>
          )}

          {items.map((item, idx) => {
            const errs = itemErrorMap.get(item.key)!;
            const touchedItem = touched[item.key] ?? {};
            const ingredient = ingredients.find(
              (i) => i.id === item.ingredientId
            );
            const productMatch =
              isSale && products
                ? products.find((p) => p.name === item.itemName.trim())
                : undefined;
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
                  {isPurchase ? (
                    <select
                      id={`name-${item.key}`}
                      value={item.ingredientId ?? ''}
                      aria-invalid={touchedItem.name && !!errs.name}
                      aria-describedby={
                        touchedItem.name && errs.name ? `name-err-${item.key}` : undefined
                      }
                      onChange={(e) => updateItem(item.key, { ingredientId: e.target.value })}
                      onBlur={() => markTouched(item.key, 'name')}
                      className={cn(
                        'h-11 w-full rounded-md border border-input bg-card px-3 text-sm lg:h-10',
                        touchedItem.name && errs.name && 'border-destructive'
                      )}
                    >
                      <option value="">
                        {loadingIngredients ? 'Memuat bahan...' : 'Pilih bahan'}
                      </option>
                      {ingredients.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id={`name-${item.key}`}
                      value={item.itemName}
                      maxLength={100}
                      list={
                        isSale && products && products.length > 0
                          ? 'manual-product-options'
                          : undefined
                      }
                      placeholder={isSale ? 'Contoh: Ayam Goreng' : 'Tepung terigu'}
                      aria-invalid={touchedItem.name && !!errs.name}
                      aria-describedby={
                        touchedItem.name && errs.name ? `name-err-${item.key}` : undefined
                      }
                      onChange={(e) => handleItemNameChange(item.key, e.target.value)}
                      onBlur={() => markTouched(item.key, 'name')}
                      className={cn(
                        'h-11 bg-card lg:h-10',
                        touchedItem.name && errs.name && 'border-destructive'
                      )}
                    />
                  )}
                  {renderItemError(item.key, 'name', `name-err-${item.key}`)}
                  {isSale && products && products.length > 0 && (
                    <p
                      className={cn(
                        'text-xs',
                        item.itemName.trim() && !productMatch
                          ? 'text-destructive'
                          : 'text-muted-foreground'
                      )}
                    >
                      {item.itemName.trim() && !productMatch
                        ? 'Produk tidak ada di menu; stok bahan tidak akan terpotong.'
                        : 'Pilih dari daftar agar stok bahan ikut terpotong.'}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`qty-${item.key}`}>Jumlah</Label>
                  <Input
                    id={`qty-${item.key}`}
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    value={item.quantity}
                    aria-invalid={touchedItem.quantity && !!errs.quantity}
                    aria-describedby={
                      touchedItem.quantity && errs.quantity ? `qty-err-${item.key}` : undefined
                    }
                    onChange={(e) => updateItem(item.key, { quantity: e.target.value })}
                    onBlur={() => markTouched(item.key, 'quantity')}
                    className={cn(
                      'h-11 bg-card lg:h-10',
                      touchedItem.quantity && errs.quantity && 'border-destructive'
                    )}
                  />
                  {renderItemError(item.key, 'quantity', `qty-err-${item.key}`)}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`unit-${item.key}`}>Satuan</Label>
                  <Input
                    id={`unit-${item.key}`}
                    value={isPurchase ? (ingredient?.unit ?? '') : item.unit}
                    readOnly={isPurchase}
                    maxLength={20}
                    placeholder={isPurchase ? 'Otomatis' : 'mis. pcs, kg'}
                    aria-invalid={touchedItem.unit && !!errs.unit}
                    aria-describedby={
                      touchedItem.unit && errs.unit ? `unit-err-${item.key}` : undefined
                    }
                    onChange={(e) => updateItem(item.key, { unit: e.target.value })}
                    onBlur={() => markTouched(item.key, 'unit')}
                    className={cn(
                      'h-11 bg-card lg:h-10',
                      touchedItem.unit && errs.unit && 'border-destructive'
                    )}
                  />
                  {renderItemError(item.key, 'unit', `unit-err-${item.key}`)}
                </div>

                <div className="col-span-2 space-y-1.5 lg:col-span-1">
                  <Label htmlFor={`price-${item.key}`}>Harga satuan</Label>
                  <Input
                    id={`price-${item.key}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    placeholder="85000"
                    value={item.unitPrice}
                    aria-invalid={touchedItem.unitPrice && !!errs.unitPrice}
                    aria-describedby={
                      touchedItem.unitPrice && errs.unitPrice ? `price-err-${item.key}` : undefined
                    }
                    onChange={(e) => updateItem(item.key, { unitPrice: e.target.value })}
                    onBlur={() => markTouched(item.key, 'unitPrice')}
                    className={cn(
                      'h-11 bg-card lg:h-10',
                      touchedItem.unitPrice && errs.unitPrice && 'border-destructive'
                    )}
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
                    className="col-span-2 h-11 w-full gap-2 text-destructive hover:text-destructive lg:col-span-1 lg:h-9 lg:w-9 lg:px-0"
                  >
                    <Trash2 aria-hidden />
                    <span className="lg:hidden">Hapus item</span>
                  </Button>
                )}

                <div className="col-span-2 space-y-1.5 lg:col-span-full">
                  <Label htmlFor={`note-${item.key}`} className="text-xs">
                    Catatan item
                  </Label>
                  <Input
                    id={`note-${item.key}`}
                    value={item.note}
                    placeholder="Opsional"
                    maxLength={500}
                    onChange={(e) => updateItem(item.key, { note: e.target.value })}
                    className="h-11 bg-card lg:h-10"
                  />
                </div>
              </fieldset>
            );
          })}

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const next = newTransactionItem();
              setItems((p) => [...p, next]);
              window.setTimeout(() => {
                document.getElementById(`name-${next.key}`)?.focus();
              }, 0);
            }}
            disabled={items.length >= MAX_ITEMS}
            className="h-11 w-full rounded-full lg:h-10"
          >
            <Plus />
            Tambah item
          </Button>
        </CardContent>
      </Card>

      <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
        <CardContent className="flex items-center justify-between p-5">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="font-heading text-3xl font-semibold tabular-nums">
            {rupiah.format(total)}
          </span>
        </CardContent>
      </Card>

      <Button
        type="submit"
        size="lg"
        disabled={submitting}
        className="h-14 w-full rounded-full text-base font-semibold lg:ml-auto lg:flex lg:w-64"
      >
        {submitting
          ? 'Menyimpan...'
          : transaction
            ? 'Simpan perubahan'
            : 'Simpan transaksi'}
      </Button>
    </form>
  );
}
