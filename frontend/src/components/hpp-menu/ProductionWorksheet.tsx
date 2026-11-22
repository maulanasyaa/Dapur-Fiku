// lembar kerja produksi berdasarkan produk yang dipilih


import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import {
  calculateHpp,
  calculateTotalCost,
  formatRupiah,
} from '@/lib/hpp-calculation';

import type { ProductionWorksheetProps } from '@/types/hpp-menu';

export default function ProductionWorksheet({
  product,
  recipe,
}: ProductionWorksheetProps) {
  const ingredientTotal = recipe.ingredients.reduce(
    (total, ingredient) => total + ingredient.quantity * ingredient.unitPrice,
    0
  );

  const additionalCostTotal = recipe.additionalCosts.reduce(
    (total, cost) => total + cost.amount,
    0
  );

  const productionTotal = calculateTotalCost(recipe);
  const hppPerUnit = calculateHpp(recipe);

  return (
    <section className="space-y-4">
      <h2 className="font-heading text-2xl font-semibold">
        Lembar Kerja Produksi
      </h2>

      <Card>
        <CardHeader>
          <CardTitle>{product.name}</CardTitle>
          <p className="text-sm text-muted-foreground">{product.category}</p>
        </CardHeader>

        <CardContent className="space-y-6">
          <div>
            <p className="mb-2 text-sm font-medium">Hasil Produksi</p>
            <div className="rounded-lg bg-muted p-3">
              <p className="text-lg font-semibold">
                {recipe.yieldQuantity} {recipe.yieldUnit}
              </p>
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-semibold">Komposisi Bahan Baku</h3>

            <div className="space-y-3">
              {recipe.ingredients.map((ingredient) => {
                const subtotal = ingredient.quantity * ingredient.unitPrice;

                return (
                  <div
                    key={ingredient.name}
                    className="flex items-center justify-between gap-3 border-b pb-3"
                  >
                    <div>
                      <p className="font-medium">{ingredient.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {ingredient.quantity} {ingredient.unit}
                        {' × '}
                        {formatRupiah(ingredient.unitPrice)}
                      </p>
                    </div>

                    <p className="text-sm font-medium">
                      {formatRupiah(subtotal)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex justify-between font-semibold">
              <span>Total Bahan Baku</span>
              <span>{formatRupiah(ingredientTotal)}</span>
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-semibold">Biaya Produksi Tambahan</h3>

            <div className="space-y-3">
              {recipe.additionalCosts.map((cost) => (
                <div
                  key={cost.name}
                  className="flex justify-between gap-3 text-sm"
                >
                  <span className="text-muted-foreground">{cost.name}</span>
                  <span className="font-medium">
                    {formatRupiah(cost.amount)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-between font-semibold">
              <span>Total Biaya Tambahan</span>
              <span>{formatRupiah(additionalCostTotal)}</span>
            </div>
          </div>

          <div className="space-y-3 rounded-lg bg-muted p-4">
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                Total Biaya Produksi
              </span>
              <span className="font-semibold">
                {formatRupiah(productionTotal)}
              </span>
            </div>

            <div className="flex justify-between gap-3 border-t pt-3">
              <div>
                <p className="font-semibold">HPP per Unit</p>
                <p className="text-xs text-muted-foreground">
                  {formatRupiah(productionTotal)} ÷ {recipe.yieldQuantity}
                </p>
              </div>

              <p className="text-xl font-bold text-primary">
                {formatRupiah(hppPerUnit)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
