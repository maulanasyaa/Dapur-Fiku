import { useMemo, useState } from 'react';
import { Search, Pencil } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { Ingredient } from '@/types/ingredient-stock';
import { formatRupiah } from '@/lib/hpp-calculation';

interface IngredientListProps {
  ingredients: Ingredient[];
  onEdit: (ingredient: Ingredient) => void;
}

export default function IngredientList({
  ingredients,
  onEdit,
}: IngredientListProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');

  const categories = useMemo(
    () => [...new Set(ingredients.map((item) => item.category))],
    [ingredients]
  );

  const filteredIngredients = ingredients.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.code.toLowerCase().includes(search.toLowerCase());

    const matchesCategory = category === 'all' || item.category === category;

    const matchesStatus =
      status === 'all' ||
      (status === 'critical' && item.stock <= item.minimumStock) ||
      (status === 'safe' && item.stock > item.minimumStock);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <section className="rounded-xl border bg-card p-4 sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-semibold">Daftar Bahan Baku</h2>
        <p className="text-sm text-muted-foreground">
          Kelola persediaan dan informasi bahan baku.
        </p>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama atau kode..."
            className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">Semua Kategori</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">Semua Status</option>
          <option value="critical">Stok Kritis</option>
          <option value="safe">Stok Aman</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[750px] text-left text-sm">
          <thead className="border-b text-muted-foreground">
            <tr>
              <th className="px-3 py-3">Bahan Baku</th>
              <th className="px-3 py-3">Kategori</th>
              <th className="px-3 py-3">Stok</th>
              <th className="px-3 py-3">Minimum</th>
              <th className="px-3 py-3">Harga / Unit</th>
              <th className="px-3 py-3">Nilai Stok</th>
              <th className="px-3 py-3">Aksi</th>
            </tr>
          </thead>

          <tbody className="divide-y">
            {filteredIngredients.map((item) => (
              <tr key={item.id}>
                <td className="px-3 py-4">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.code}</p>
                </td>
                <td className="px-3 py-4">{item.category}</td>
                <td className="px-3 py-4">
                  {item.stock.toLocaleString('id-ID')} {item.unit}
                </td>
                <td className="px-3 py-4">
                  {item.minimumStock.toLocaleString('id-ID')} {item.unit}
                </td>
                <td className="px-3 py-4">{formatRupiah(item.unitPrice)}</td>
                <td className="px-3 py-4">
                  {formatRupiah(item.stock * item.unitPrice)}
                </td>
                <td className="px-3 py-4">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onEdit(item)}
                  >
                    <Pencil className="mr-1 size-3" />
                    Edit
                  </Button>
                </td>
              </tr>
            ))}

            {filteredIngredients.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="py-8 text-center text-muted-foreground"
                >
                  Bahan baku tidak ditemukan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
