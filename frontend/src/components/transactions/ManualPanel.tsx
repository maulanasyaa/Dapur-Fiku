import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Item {
  id: string;
  name: string;
  qty: string;
  price: string;
}

const newItem = (): Item => ({
  id: crypto.randomUUID(),
  name: '',
  qty: '1',
  price: '',
});

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export default function ManualPanel() {
  const [items, setItems] = useState<Item[]>([newItem()]);

  const total = useMemo(
    () =>
      items.reduce(
        (sum, i) => sum + (Number(i.qty) || 0) * (Number(i.price) || 0),
        0
      ),
    [items]
  );
  const valid = items.every(
    (i) => i.name.trim() && Number(i.qty) > 0 && Number(i.price) > 0
  );

  const update = (id: string, patch: Partial<Item>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: kirim `items` ke API
    toast.success('Transaksi disimpan');
    setItems([newItem()]);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full space-y-4 lg:max-w-3xl"
    >
      <Card className="gap-0 rounded-2xl border-0 py-0 shadow-sm">
        <CardContent className="space-y-4 p-5">
          {items.map((item, idx) => (
            <fieldset
              key={item.id}
              className="grid grid-cols-2 gap-3 rounded-xl bg-muted p-4 lg:grid-cols-[minmax(0,1fr)_6rem_10rem_auto] lg:items-end"
            >
              <legend className="sr-only">Item {idx + 1}</legend>

              <div className="col-span-2 space-y-1.5 lg:col-span-1">
                <Label htmlFor={`name-${item.id}`}>Nama kue</Label>
                <Input
                  id={`name-${item.id}`}
                  value={item.name}
                  placeholder="Chiffon Pandan"
                  onChange={(e) => update(item.id, { name: e.target.value })}
                  className="bg-card"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`qty-${item.id}`}>Jumlah</Label>
                <Input
                  id={`qty-${item.id}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={item.qty}
                  onChange={(e) => update(item.id, { qty: e.target.value })}
                  className="bg-card"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`price-${item.id}`}>Harga satuan</Label>
                <Input
                  id={`price-${item.id}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="85000"
                  value={item.price}
                  onChange={(e) => update(item.id, { price: e.target.value })}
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
                    setItems((p) => p.filter((i) => i.id !== item.id))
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
            onClick={() => setItems((p) => [...p, newItem()])}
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
