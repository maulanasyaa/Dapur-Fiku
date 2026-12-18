import { useState } from 'react';
import { AlertCircle, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { Button } from '@/components/ui/button';

import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useHppMenu } from '@/hooks/useHppMenu';
import { useAppPreferences } from '@/providers/app-preferences';

import type { Product, RecipeDetail } from '@/types/hpp-menu';

import ProductList from '@/components/hpp-menu/ProductList';
import { ProductListSkeleton } from '@/components/hpp-menu/ProductListSkeleton';
import ProductionWorksheet from '@/components/hpp-menu/ProductionWorksheet';
import { ProductionWorksheetSkeleton } from '@/components/hpp-menu/ProductionWorksheetSkeleton';
import AddRecipeDialog from '@/components/hpp-menu/AddRecipeDialog';

export default function HppMenu() {
  // Subscribe ke preferensi agar format uang re-render saat berubah.
  useAppPreferences();
  useDocumentTitle('HPP & Menu — Dapur Fiku');

  const {
    products,
    isLoading,
    error,
    retry,
    refreshProducts,
    addProduct,
    updateProductPrice,
    deleteProduct,
  } = useHppMenu();

  // Simpan ID saja; produk terpilih diturunkan dari daftar terbaru.
  // Dengan begitu menu pertama otomatis terpilih setelah data selesai dimuat,
  // dan perubahan harga dari server selalu tercermin tanpa state duplikat.
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const selectedProduct =
    products.find((product) => product.id === selectedProductId) ??
    products[0] ??
    null;
  const selectedRecipe = selectedProduct?.recipe;

  // Menyimpan menu dan resep baru
  async function handleAddProduct(
    productData: Omit<Product, 'id'>,
    recipeData: RecipeDetail
  ) {
    const newProduct = await addProduct(productData, recipeData);

    // Refetch agar daftar sinkron dengan server, lalu pilih produk baru.
    // Kalau refetch gagal, produk sudah masuk state lokal dari addProduct;
    // jangan lempar error agar dialog tidak menampilkan gagal simpan padahal
    // menu sudah tersimpan (mencegah simpan ganda).
    let freshProducts: Product[];
    try {
      freshProducts = await refreshProducts();
    } catch {
      freshProducts = [];
    }

    const selected =
      freshProducts.find((product) => product.id === newProduct.id) ??
      newProduct;
    setSelectedProductId(selected.id);
    toast.success('Menu berhasil ditambahkan');
  }

  // Perbarui harga jual produk terpilih (bisa juga dari ProductionWorksheet)
  async function handlePriceChange(price: number) {
    if (!selectedProduct) return;
    if (!Number.isFinite(price) || price < 0) return;

    try {
      await updateProductPrice(selectedProduct.id, price);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gagal menyimpan harga jual.';
      toast.error('Gagal menyimpan harga jual', { description: message });
      throw err;
    }
  }

  // Hapus menu/resep yang sedang dipilih.
  async function handleDeleteProduct() {
    if (!selectedProduct) return;

    const deletedId = selectedProduct.id;

    try {
      await deleteProduct(deletedId);

      // Refetch lalu pilih produk pertama yang tersisa (jika ada).
      let freshProducts: Product[] = [];
      try {
        freshProducts = await refreshProducts();
      } catch {
        freshProducts = products.filter((product) => product.id !== deletedId);
      }

      setSelectedProductId(freshProducts[0]?.id ?? null);
      toast.success('Menu berhasil dihapus');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gagal menghapus menu.';
      toast.error('Gagal menghapus menu', { description: message });
    }
  }

  return (
    <AppSidebar>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 pb-28 sm:px-6 lg:px-8">
        <header className="mb-8">
          <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
            Kalkulasi HPP & Manajemen Menu
          </h1>

          <p className="mt-2 text-muted-foreground">
            Kelola resep, komposisi bahan, dan biaya produksi usaha Anda.
          </p>
        </header>

        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="h-11 w-full sm:h-9 sm:w-auto"
          >
            <Plus aria-hidden="true" className="mr-2 size-4" />
            Tambah Resep / Menu Baru
          </Button>
        </div>

        {error && !isLoading ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center"
          >
            <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10">
              <AlertCircle
                aria-hidden="true"
                className="size-5 text-destructive"
              />
            </div>

            <div className="space-y-1">
              <p className="text-sm font-medium">Gagal memuat daftar menu</p>
              <p className="max-w-sm text-xs text-muted-foreground">{error}</p>
            </div>

            <Button variant="outline" className="h-11 px-4" onClick={retry}>
              <RefreshCw aria-hidden="true" className="mr-2 size-3.5" />
              Coba lagi
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.5fr)]">
            {isLoading ? (
              <ProductListSkeleton />
            ) : (
              <ProductList
                products={products}
                selectedProductId={selectedProduct?.id ?? ''}
                onSelectProduct={(product) =>
                  setSelectedProductId(product.id)
                }
              />
            )}

            {isLoading ? (
              <ProductionWorksheetSkeleton />
            ) : !selectedProduct ? (
              <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
                Pilih menu untuk melihat rincian biaya produksinya.
              </div>
            ) : !selectedRecipe ? (
              <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
                {selectedProduct.name} belum memiliki resep. Tambahkan resep
                untuk menghitung HPP.
              </div>
            ) : (
              <ProductionWorksheet
                key={selectedProduct.id}
                product={selectedProduct}
                recipe={selectedRecipe}
                onPriceChange={handlePriceChange}
                onDelete={handleDeleteProduct}
              />
            )}
          </div>
        )}
      </main>

      <AddRecipeDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSave={handleAddProduct}
      />
    </AppSidebar>
  );
}
