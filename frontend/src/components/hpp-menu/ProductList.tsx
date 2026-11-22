import { cn } from '@/lib/utils';
import type { ProductListProps } from '@/types/hpp-menu';

export default function ProductList({
  products,
  recipes,
  selectedProductId,
  onSelectProduct,
}: ProductListProps) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-heading text-2xl font-semibold">Daftar Menu</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pilih menu untuk melihat rincian biaya produksinya.
        </p>
      </div>

      {products.length === 0 ? (
        <div className="rounded-lg border p-6 text-sm text-muted-foreground">
          Belum ada menu. Tambahkan resep/menu baru untuk mulai menghitung HPP.
        </div>
      ) : (
        <ul className="space-y-3">
          {products.map((product) => {
            const recipe = recipes[product.id];
            const isSelected = selectedProductId === product.id;

            return (
              <li key={product.id}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectProduct(product)}
                  className={cn(
                    'w-full rounded-lg border p-4 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected && 'border-primary bg-accent'
                  )}
                >
                  <span className="block font-medium">{product.name}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {product.category}
                  </span>
                  <span className="mt-3 block text-xs text-muted-foreground">
                    {recipe
                      ? `${recipe.ingredients.length} bahan · Hasil ${recipe.yieldQuantity} ${recipe.yieldUnit}`
                      : 'Belum ada resep'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
