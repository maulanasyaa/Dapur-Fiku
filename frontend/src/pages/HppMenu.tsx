import { useState } from 'react';
import { Plus } from 'lucide-react';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { Button } from '@/components/ui/button';

import { useHppMenu } from '@/hooks/useHppMenu';

import type { Product, RecipeDetail } from '@/types/hpp-menu';

import ProductList from '@/components/hpp-menu/ProductList';
import ProductionWorksheet from '@/components/hpp-menu/ProductionWorksheet';
import AddRecipeDialog from '@/components/hpp-menu/AddRecipeDialog';

export default function HppMenu() {
  // Mengambil data produk dan resep dari custom hook
  const { products, recipes, addProduct, updateProductPrice } = useHppMenu();

  const [selectedProduct, setSelectedProduct] = useState<Product>(products[0]);

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isSimulationOpen, setIsSimulationOpen] = useState(false);

  const selectedRecipe = recipes[selectedProduct.id];

  // Menyimpan menu dan resep baru
  function handleAddProduct(
    productData: Omit<Product, 'id'>,
    recipeData: RecipeDetail
  ) {
    const newProduct = addProduct(productData, recipeData);

    setSelectedProduct(newProduct);
    setIsAddDialogOpen(false);
  }

  // Perbarui harga jual produk terpilih (bisa juga dari ProductionWorksheet)
  function handlePriceChange(price: number) {
    if (!Number.isFinite(price) || price < 0) return;
    updateProductPrice(selectedProduct.id, price);
    setSelectedProduct((current) => ({ ...current, price }));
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
          <Button
            variant="outline"
            onClick={() => setIsSimulationOpen(true)}
            disabled={!selectedRecipe}
          >
            Simulasi Kenaikan Bahan Baku
          </Button>

          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="mr-2 size-4" />
            Tambah Resep / Menu Baru
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.5fr)]">
          <ProductList
            products={products}
            recipes={recipes}
            selectedProductId={selectedProduct.id}
            onSelectProduct={setSelectedProduct}
          />

          {selectedRecipe && (
            <ProductionWorksheet
              product={selectedProduct}
              recipe={selectedRecipe}
              onPriceChange={handlePriceChange}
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
