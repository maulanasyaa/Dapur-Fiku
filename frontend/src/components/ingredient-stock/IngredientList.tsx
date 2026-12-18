import { useMemo, useState } from 'react';
import { Search, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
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
import type { Ingredient } from '@/types/ingredient-stock';
import { formatRupiah } from '@/lib/hpp-calculation';
import {
  getIngredientStatus,
  INGREDIENT_STATUS,
  type IngredientStatus,
} from '@/lib/ingredient-status';
import { Skeleton } from '@/components/ui/skeleton';

interface IngredientListProps {
  ingredients: Ingredient[];
  isLoading?: boolean;
  onEdit: (ingredient: Ingredient) => void;
  onDelete: (id: string) => Promise<void>;
  onAdd?: () => void;
}

function StatusBadge({ item }: { item: Ingredient }) {
  const status = getIngredientStatus(item);
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-medium ${INGREDIENT_STATUS[status].badge}`}
    >
      {INGREDIENT_STATUS[status].label}
    </span>
  );
}

const formatAmount = (value: number) =>
  value.toLocaleString('id-ID', { maximumFractionDigits: 2 });

export default function IngredientList({
  ingredients,
  isLoading = false,
  onEdit,
  onDelete,
  onAdd,
}: IngredientListProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState<'all' | IngredientStatus>('all');
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const categories = useMemo(
    () => [...new Set(ingredients.map((item) => item.category))].sort(),
    [ingredients]
  );

  const filteredIngredients = ingredients.filter((item) => {
    const keyword = search.trim().toLowerCase();
    const matchesSearch =
      keyword === '' ||
      item.name.toLowerCase().includes(keyword) ||
      item.code.toLowerCase().includes(keyword);

    const matchesCategory = category === 'all' || item.category === category;
    const matchesStatus =
      status === 'all' || getIngredientStatus(item) === status;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const hasFilter =
    search.trim() !== '' || category !== 'all' || status !== 'all';

  function resetFilters() {
    setSearch('');
    setCategory('all');
    setStatus('all');
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await onDelete(deleteTarget.id);
      toast.success(`"${deleteTarget.name}" dihapus`);
      setDeleteTarget(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal menghapus bahan baku.';
      setDeleteError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  }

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
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama atau kode..."
            aria-label="Cari bahan baku"
            className="h-11 w-full rounded-md border bg-background pl-9 pr-3 text-sm sm:h-10"
          />
        </div>

        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          aria-label="Filter kategori"
          className="h-11 rounded-md border bg-background px-3 text-sm sm:h-10"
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
          onChange={(event) =>
            setStatus(event.target.value as 'all' | IngredientStatus)
          }
          aria-label="Filter status stok"
          className="h-11 rounded-md border bg-background px-3 text-sm sm:h-10"
        >
          <option value="all">Semua Status</option>
          <option value="critical">Stok Kritis</option>
          <option value="low">Stok Menipis</option>
          <option value="safe">Stok Aman</option>
        </select>
      </div>

      {!isLoading && ingredients.length > 0 && (
        <div className="mb-4 flex items-center justify-between gap-3 text-sm">
          <p className="text-muted-foreground">
            Menampilkan {filteredIngredients.length} dari {ingredients.length}{' '}
            bahan
          </p>
          {hasFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:h-9"
            >
              <X className="size-4" aria-hidden />
              Hapus filter
            </button>
          )}
        </div>
      )}

      {/* Mobile: kartu bertumpuk agar tidak perlu scroll horizontal. */}
      <div className="space-y-3 md:hidden">
        {isLoading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="rounded-xl border p-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-2 h-3 w-20" />
                <Skeleton className="mt-4 h-3 w-full" />
              </div>
            ))
          : filteredIngredients.map((item) => (
              <article key={item.id} className="rounded-xl border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium break-words">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.code} · {item.category}
                    </p>
                  </div>
                  <StatusBadge item={item} />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Stok</dt>
                    <dd className="font-medium">
                      {formatAmount(item.stock)} {item.unit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Minimum</dt>
                    <dd>
                      {formatAmount(item.minimumStock)} {item.unit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Harga / Unit
                    </dt>
                    <dd>{formatRupiah(item.unitPrice)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Nilai Stok
                    </dt>
                    <dd>{formatRupiah(item.stock * item.unitPrice)}</dd>
                  </div>
                </dl>

                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    className="h-11 flex-1"
                    onClick={() => onEdit(item)}
                  >
                    <Pencil className="mr-1.5 size-4" aria-hidden />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    className="h-11 w-11 text-muted-foreground hover:text-destructive"
                    aria-label={`Hapus ${item.name}`}
                    onClick={() => {
                      setDeleteError('');
                      setDeleteTarget(item);
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </div>
              </article>
            ))}
      </div>

      {/* Desktop: tabel. */}
      <div className="hidden md:block">
        <table className="w-full text-left text-sm">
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
            {isLoading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <tr key={index}>
                    <td className="px-3 py-4">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="mt-2 h-3 w-16" />
                    </td>
                    <td className="px-3 py-4">
                      <Skeleton className="h-4 w-20" />
                    </td>
                    <td className="px-3 py-4">
                      <Skeleton className="h-4 w-16" />
                    </td>
                    <td className="px-3 py-4">
                      <Skeleton className="h-4 w-16" />
                    </td>
                    <td className="px-3 py-4">
                      <Skeleton className="h-4 w-24" />
                    </td>
                    <td className="px-3 py-4">
                      <Skeleton className="h-4 w-24" />
                    </td>
                    <td className="px-3 py-4">
                      <Skeleton className="h-8 w-20" />
                    </td>
                  </tr>
                ))
              : filteredIngredients.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-4">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.code}
                      </p>
                    </td>
                    <td className="px-3 py-4">{item.category}</td>
                    <td className="px-3 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">
                          {formatAmount(item.stock)} {item.unit}
                        </span>
                        <StatusBadge item={item} />
                      </div>
                    </td>
                    <td className="px-3 py-4">
                      {formatAmount(item.minimumStock)} {item.unit}
                    </td>
                    <td className="px-3 py-4">
                      {formatRupiah(item.unitPrice)}
                    </td>
                    <td className="px-3 py-4">
                      {formatRupiah(item.stock * item.unitPrice)}
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-9"
                          onClick={() => onEdit(item)}
                        >
                          <Pencil className="mr-1 size-3.5" aria-hidden />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Hapus ${item.name}`}
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(item);
                          }}
                          className="size-9 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {!isLoading && filteredIngredients.length === 0 && (
        <div className="rounded-xl border border-dashed bg-muted/40 px-4 py-10 text-center">
          {ingredients.length === 0 ? (
            <>
              <p className="font-medium">Belum ada bahan baku</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Tambahkan bahan baku pertama untuk mulai memantau stok dan
                menghitung HPP menu.
              </p>
              {onAdd && (
                <Button className="mt-4 h-11 sm:h-9" onClick={onAdd}>
                  Tambah Bahan
                </Button>
              )}
            </>
          ) : (
            <>
              <p className="font-medium">Tidak ada bahan yang cocok</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Coba ubah kata kunci atau hapus filter untuk melihat semua
                bahan.
              </p>
              {hasFilter && (
                <Button
                  variant="outline"
                  className="mt-4 h-11 sm:h-9"
                  onClick={resetFilters}
                >
                  Hapus filter
                </Button>
              )}
            </>
          )}
        </div>
      )}

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setDeleteTarget(null);
            setDeleteError('');
          }
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus bahan baku?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteTarget?.name}" akan dihapus permanen beserta riwayat
              stoknya. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {deleteError && (
            <p
              role="alert"
              className="rounded-lg border border-expense/30 bg-expense/10 p-3 text-sm text-expense"
            >
              {deleteError}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className="h-11 sm:h-9">
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              className="h-11 sm:h-9"
              onClick={(event) => {
                // Dialog tidak ditutup otomatis: tetap terbuka bila hapus gagal.
                event.preventDefault();
                void handleDelete();
              }}
            >
              {deleting ? 'Menghapus...' : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
