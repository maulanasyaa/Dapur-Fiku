import { useEffect, useState } from 'react';
import { Plus, ClipboardList, Download, RefreshCw, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { Button } from '@/components/ui/button';

import InventorySummary from '@/components/ingredient-stock/InventorySummary';
import IngredientList from '@/components/ingredient-stock/IngredientList';
import IngredientDialog from '@/components/ingredient-stock/IngredientDialog';
import StockAdjustmentDialog from '@/components/ingredient-stock/StockAdjustmentDialog';
import StockAlert from '@/components/ingredient-stock/StockAlert';
import DownloadReportDialog from '@/components/ingredient-stock/DownloadReportDialog';
import MovementHistory from '@/components/ingredient-stock/MovementHistory';

import { useIngredients } from '@/providers/IngredientsContext';
import { useAppPreferences } from '@/providers/app-preferences';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { api } from '@/lib/api';
import type { Ingredient, IngredientInput } from '@/types/ingredient-stock';
import type { Product } from '@/types/hpp-menu';

function IngredientStockSkeleton() {
  return (
    <div className="space-y-6">
      {/* Ringkasan persediaan */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="motion-safe:animate-pulse space-y-3 rounded-2xl border bg-card p-5"
          >
            <div className="h-4 w-24 rounded bg-muted" />
            <div className="h-8 w-32 rounded bg-muted" />
          </div>
        ))}
      </div>

      {/* Peringatan stok */}
      <div className="motion-safe:animate-pulse rounded-2xl border bg-card p-4">
        <div className="h-4 w-2/3 rounded bg-muted" />
      </div>

      {/* Daftar bahan baku */}
      <div className="rounded-2xl border bg-card">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div className="h-5 w-40 motion-safe:animate-pulse rounded bg-muted" />
          <div className="h-9 w-32 motion-safe:animate-pulse rounded-full bg-muted" />
        </div>
        <div className="divide-y">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4">
              <div className="size-10 motion-safe:animate-pulse rounded-full bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/3 motion-safe:animate-pulse rounded bg-muted" />
                <div className="h-3 w-1/2 motion-safe:animate-pulse rounded bg-muted" />
              </div>
              <div className="h-4 w-20 motion-safe:animate-pulse rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>

      {/* Riwayat pergerakan stok */}
      <div className="motion-safe:animate-pulse rounded-2xl border bg-card">
        <div className="border-b px-5 py-4">
          <div className="h-5 w-44 rounded bg-muted" />
        </div>
        <div className="space-y-3 p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-4 w-full rounded bg-muted" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function IngredientStock() {
  useDocumentTitle('Bahan Baku & Stok — Dapur Fiku');
  const { lowStockAlerts } = useAppPreferences();

  // Mengambil data dan fungsi pengelolaan bahan baku dari Context.
  const {
    ingredients,
    movements,
    isLoading,
    error,
    refresh,
    addIngredient,
    updateIngredient,
    deleteIngredient,
    applyStockMovement,
  } = useIngredients();

  // Mengatur kondisi dialog dan bahan baku yang sedang dipilih.
  const [isIngredientDialogOpen, setIsIngredientDialogOpen] = useState(false);
  const [isStockDialogOpen, setIsStockDialogOpen] = useState(false);
  const [isDownloadDialogOpen, setIsDownloadDialogOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] =
    useState<Ingredient | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsFailed, setProductsFailed] = useState(false);

  // Refetch setiap halaman dibuka agar data selalu segar (tidak butuh reload
  // manual). Panggilan bersamaan dengan mount provider digabung oleh context.
  useEffect(() => {
    void refresh();
    api
      .get<Product[]>('/products')
      .then(({ data }) => {
        setProducts(data);
        setProductsFailed(false);
      })
      .catch(() => setProductsFailed(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Menambahkan bahan baku baru atau memperbarui data yang dipilih.
  // Error dibiarkan naik agar dialog tetap terbuka dan bisa menampilkan pesan.
  async function handleSaveIngredient(data: IngredientInput) {
    if (selectedIngredient) {
      await updateIngredient(selectedIngredient.id, data);
      toast.success('Bahan diperbarui');
    } else {
      await addIngredient(data);
      toast.success('Bahan ditambahkan');
    }
    setSelectedIngredient(null);
    setIsIngredientDialogOpen(false);
  }

  // Memilih bahan baku untuk diedit.
  function handleEditIngredient(ingredient: Ingredient) {
    setSelectedIngredient(ingredient);
    setIsIngredientDialogOpen(true);
  }

  // Membuka dialog tambah bahan baku dengan form kosong.
  function handleOpenAddDialog() {
    setSelectedIngredient(null);
    setIsIngredientDialogOpen(true);
  }

  // Gagal memuat dan belum ada data: tampilkan kartu error, bukan halaman kosong
  // yang terlihat seperti "belum ada bahan".
  const showErrorState = Boolean(error) && ingredients.length === 0;

  return (
    <AppSidebar>
      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
              Bahan Baku & Manajemen Stok
            </h1>
            <p className="mt-2 text-muted-foreground">
              Kelola bahan baku dan persediaan usaha Anda.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {/* Membuka dialog untuk penyesuaian stok. */}
            <Button
              variant="outline"
              className="h-11 sm:h-9"
              onClick={() => setIsStockDialogOpen(true)}
            >
              <ClipboardList className="mr-2 size-4" />
              Penyesuaian Stok
            </Button>

            {/* Membuka dialog untuk mengatur unduhan laporan stok. */}
            <Button
              variant="outline"
              className="h-11 sm:h-9"
              onClick={() => setIsDownloadDialogOpen(true)}
            >
              <Download className="mr-2 size-4" />
              Download Laporan
            </Button>

            <Button className="h-11 sm:h-9" onClick={handleOpenAddDialog}>
              <Plus className="mr-2 size-4" />
              Tambah Bahan
            </Button>
          </div>
        </header>

        {showErrorState ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 rounded-2xl border border-expense/30 bg-expense/10 p-5 text-expense sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
              <div>
                <p className="font-medium">Gagal memuat bahan baku</p>
                <p className="text-sm text-expense/90">{error}</p>
              </div>
            </div>
            <Button
              variant="outline"
              className="h-11 shrink-0 sm:h-9"
              onClick={() => void refresh()}
            >
              <RefreshCw className="mr-2 size-4" />
              Coba lagi
            </Button>
          </div>
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-expense/30 bg-expense/10 p-4 text-sm text-expense"
              >
                {error}
              </div>
            )}

            {isLoading ? (
              <IngredientStockSkeleton />
            ) : (
              <>
                {/* Menampilkan ringkasan persediaan bahan baku. */}
                <InventorySummary
                  ingredients={ingredients}
                  movements={movements}
                  products={products}
                  productsFailed={productsFailed}
                />

                {/* Peringatan stok bisa dimatikan lewat Pengaturan. */}
                {lowStockAlerts && <StockAlert ingredients={ingredients} />}

                {/* Menampilkan daftar bahan baku dan menyediakan fitur edit. */}
                <IngredientList
                  ingredients={ingredients}
                  isLoading={isLoading}
                  onEdit={handleEditIngredient}
                  onDelete={deleteIngredient}
                  onAdd={handleOpenAddDialog}
                />

                <MovementHistory movements={movements} isLoading={isLoading} />
              </>
            )}
          </>
        )}

        {/* Dialog tambah dan edit bahan baku. */}
        <IngredientDialog
          open={isIngredientDialogOpen}
          onOpenChange={setIsIngredientDialogOpen}
          onSave={handleSaveIngredient}
          ingredient={selectedIngredient}
          categories={[...new Set(ingredients.map((item) => item.category))]}
        />

        {/* Dialog untuk memproses perubahan stok. */}
        <StockAdjustmentDialog
          open={isStockDialogOpen}
          onOpenChange={setIsStockDialogOpen}
          ingredients={ingredients}
          onSave={applyStockMovement}
        />

        {/* Dialog untuk memilih periode dan format laporan stok. */}
        <DownloadReportDialog
          open={isDownloadDialogOpen}
          onOpenChange={setIsDownloadDialogOpen}
        />
      </main>
    </AppSidebar>
  );
}
