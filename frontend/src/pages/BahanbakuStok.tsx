import { useState } from 'react';
import { Plus, ClipboardList } from 'lucide-react';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { Button } from '@/components/ui/button';

import InventorySummary from '@/components/bahanbaku-stok/InventorySummary';
import IngredientList from '@/components/bahanbaku-stok/IngredientList';
import IngredientDialog from '@/components/bahanbaku-stok/IngredientDialog';
import StockAdjustmentDialog from '@/components/bahanbaku-stok/StockAdjustmentDialog';
import StockAlert from '@/components/bahanbaku-stok/StockAlert';

import { useIngredients } from '@/hooks/useIngredients';
import type { Ingredient } from '@/types/bahanbaku-stok';

export default function BahanbakuStok() {
  // Mengambil data dan fungsi pengelolaan bahan baku dari Context.
  const { ingredients, addIngredient, updateIngredient, applyStockMovement } =
    useIngredients();

  // Mengatur kondisi buka/tutup dialog dan bahan baku yang dipilih.
  const [isIngredientDialogOpen, setIsIngredientDialogOpen] = useState(false);
  const [isStockDialogOpen, setIsStockDialogOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] =
    useState<Ingredient | null>(null);

  // Menentukan apakah data baru ditambahkan atau data lama diperbarui.
  function handleSaveIngredient(data: Omit<Ingredient, 'id'>) {
    if (selectedIngredient) {
      updateIngredient(selectedIngredient.id, data);
    } else {
      addIngredient(data);
    }

    setSelectedIngredient(null);
  }

  // Memilih bahan baku yang akan diedit dan membuka dialog.
  function handleEditIngredient(ingredient: Ingredient) {
    setSelectedIngredient(ingredient);
    setIsIngredientDialogOpen(true);
  }

  // Membuka dialog tambah bahan baku dengan pilihan kosong.
  function handleOpenAddDialog() {
    setSelectedIngredient(null);
    setIsIngredientDialogOpen(true);
  }

  return (
    // Membungkus halaman dengan layout Sidebar.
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
            {/* Membuka dialog untuk melakukan penyesuaian stok. */}
            <Button
              variant="outline"
              onClick={() => setIsStockDialogOpen(true)}
            >
              <ClipboardList className="mr-2 size-4" />
              Penyesuaian Stok
            </Button>

            {/* Membuka dialog untuk menambahkan bahan baku. */}
            <Button onClick={handleOpenAddDialog}>
              <Plus className="mr-2 size-4" />
              Tambah Bahan
            </Button>
          </div>
        </header>

        {/* Menampilkan ringkasan persediaan bahan baku. */}
        <InventorySummary ingredients={ingredients} />

        {/* Menampilkan peringatan jika terdapat stok yang perlu diperhatikan. */}
        <StockAlert ingredients={ingredients} />

        {/* Menampilkan daftar bahan baku dan menyediakan aksi edit. */}
        <IngredientList
          ingredients={ingredients}
          onEdit={handleEditIngredient}
        />

        {/* Dialog untuk menambah atau mengedit bahan baku. */}
        <IngredientDialog
          open={isIngredientDialogOpen}
          onOpenChange={setIsIngredientDialogOpen}
          onSave={handleSaveIngredient}
          ingredient={selectedIngredient}
        />

        {/* Dialog untuk mengelola pergerakan dan penyesuaian stok. */}
        <StockAdjustmentDialog
          open={isStockDialogOpen}
          onOpenChange={setIsStockDialogOpen}
          ingredients={ingredients}
          onSave={applyStockMovement}
        />
      </main>
    </AppSidebar>
  );
}
