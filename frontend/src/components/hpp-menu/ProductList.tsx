import { UtensilsCrossed, Layers, ChefHat } from 'lucide-react';

import { cn } from '@/lib/utils';
import { formatRupiah } from '@/lib/hpp-calculation';
import type { ProductListProps } from '@/types/hpp-menu';

export default function ProductList({
  products,
  selectedProductId,
  onSelectProduct,
}: ProductListProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-2xl font-semibold">Daftar Menu</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pilih menu untuk melihat rincian biaya produksinya.
          </p>
        </div>
        <span
          className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
          aria-label={`${products.length} menu`}
        >
          <Layers className="size-3.5" aria-hidden />
          {products.length}
        </span>
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <ChefHat className="mx-auto size-8 text-muted-foreground/60" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">
            Belum ada menu. Tambahkan resep/menu baru untuk mulai menghitung HPP.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {products.map((product) => {
            const recipe = product.recipe;
            const isSelected = selectedProductId === product.id;

            return (
              <li key={product.id}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectProduct(product)}
                  className={cn(
                    'group w-full rounded-xl border bg-card p-4 text-left transition-all duration-200',
                    'hover:-translate-y-0.5 motion-safe:hover:-translate-y-0.5 hover:shadow-md',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected
                      ? 'border-primary ring-1 ring-primary/30 bg-accent/60 shadow-sm'
                      : 'hover:border-primary/30 hover:bg-accent/40'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors',
                        isSelected
                          ? 'bg-primary/10 text-primary'
                          : 'bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary'
                      )}
                    >
                      <UtensilsCrossed className="size-5" aria-hidden />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate font-semibold">{product.name}</p>
                        {product.price > 0 ? (
                          <p className="shrink-0 text-sm font-semibold text-primary">
                            {formatRupiah(product.price)}
                          </p>
                        ) : (
                          <span className="shrink-0 text-xs font-medium text-muted-foreground">
                            Harga belum diatur
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {product.category}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        {recipe ? (
                          <>
                            <span className="inline-flex items-center gap-1">
                              <Layers className="size-3" aria-hidden />
                              {recipe.ingredients.length} bahan
                            </span>
                            <span>
                              Hasil {recipe.yieldQuantity} {recipe.yieldUnit}
                            </span>
                          </>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-warning/10 px-2 py-0.5 font-medium text-warning">
                            Belum ada resep
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
