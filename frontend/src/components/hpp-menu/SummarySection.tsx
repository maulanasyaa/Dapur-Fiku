import { formatRupiah } from '@/lib/hpp-calculation';

interface SummarySectionProps {
  ingredientTotal: number;
  additionalCostTotal: number;
}

export function SummarySection({
  ingredientTotal,
  additionalCostTotal,
}: SummarySectionProps) {
  return (
    <section className="space-y-2 rounded-lg bg-muted p-4">
      <h3 className="font-semibold">Ringkasan Biaya Produksi</h3>

      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Total Bahan Baku</span>
        <span>{formatRupiah(ingredientTotal)}</span>
      </div>

      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Biaya Tambahan</span>
        <span>{formatRupiah(additionalCostTotal)}</span>
      </div>

      <div className="flex justify-between border-t pt-3 font-semibold">
        <span>Total Biaya Produksi</span>
        <span>{formatRupiah(ingredientTotal + additionalCostTotal)}</span>
      </div>
    </section>
  );
}
