import { useState } from 'react';
import { Plus } from 'lucide-react';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { Button } from '@/components/ui/button';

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
  // Mengambil data produk dan resep dari custom hook
  const {
    products,
    isLoading,
    refreshProducts,
    addProduct,
    updateProductPrice,
    deleteProduct,
  } = useHppMenu();

  // Crash-safe: null ketika belum ada produk (hindari undefined → crash)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(
    products[0] ?? null
  );

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const selectedRecipe = selectedProduct?.recipe;

  // Menyimpan menu dan resep baru
  async function handleAddProduct(
    productData: Omit<Product, 'id'>,
    recipeData: RecipeDetail
  ) {
    const newProduct = await addProduct(productData, recipeData);

    // Refetch agar daftar sinkron dengan server, lalu pilih produk baru.
    const freshProducts = await refreshProducts();
    const selected =
      freshProducts.find((p) => p.id === newProduct.id) ?? newProduct;
    setSelectedProduct(selected);
    setIsAddDialogOpen(false);
  }

  // Perbarui harga jual produk terpilih (bisa juga dari ProductionWorksheet)
  async function handlePriceChange(price: number) {
    if (!selectedProduct) return;
    if (!Number.isFinite(price) || price < 0) return;
    await updateProductPrice(selectedProduct.id, price);
    setSelectedProduct((current) => (current ? { ...current, price } : current));
  }

  // Hapus menu/resep yang sedang dipilih.
  async function handleDeleteProduct() {
    if (!selectedProduct) return;
    await deleteProduct(selectedProduct.id);

    // Refetch lalu pilih produk pertama yang tersisa (jika ada).
    const freshProducts = await refreshProducts();
    setSelectedProduct(freshProducts[0] ?? null);
  }

  return (
    <AppSidebar>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8">
          <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
            Kalkulasi HPP & Manajemen Menu
          </h1>

          <p className="mt-2 text-muted-foreground">
            Kelola resep, komposisi bahan, dan biaya produksi usaha Anda.
          </p>
        </header>

        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="mr-2 size-4" />
            Tambah Resep / Menu Baru
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.5fr)]">
          {isLoading ? (
            <ProductListSkeleton />
          ) : (
            <ProductList
              products={products}
              selectedProductId={selectedProduct?.id ?? ''}
              onSelectProduct={setSelectedProduct}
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
              {selectedProduct.name} belum memiliki resep. Tambahkan resep untuk
              menghitung HPP.
            </div>
          ) : (
            <ProductionWorksheet
              product={selectedProduct}
              recipe={selectedRecipe}
              onPriceChange={handlePriceChange}
              onDelete={handleDeleteProduct}
            />
          )}
        </div>
      </main>

      <AddRecipeDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSave={handleAddProduct}
      />
    </AppSidebar>
  );
}
