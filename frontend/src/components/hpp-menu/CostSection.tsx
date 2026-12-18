import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { formatRupiah } from '@/lib/hpp-calculation';

import type { CostComponent } from '@/types/hpp-menu';

interface CostSectionProps {
  availableCosts: string[];
  selectedCostName: string;
  onSelectedCostChange: (name: string) => void;
  costAmount: string;
  onCostAmountChange: (amount: string) => void;
  additionalCosts: CostComponent[];
  onAddCost: () => void;
  onRemoveCost: (name: string) => void;
}

export function CostSection({
  availableCosts,
  selectedCostName,
  onSelectedCostChange,
  costAmount,
  onCostAmountChange,
  additionalCosts,
  onAddCost,
  onRemoveCost,
}: CostSectionProps) {
  const amount = Number(costAmount);
  const costAmountInvalid =
    costAmount.trim() !== '' && (!Number.isFinite(amount) || amount <= 0);

  const canAddCost =
    Boolean(selectedCostName) &&
    costAmount.trim() !== '' &&
    Number.isFinite(amount) &&
    amount > 0;

  const additionalCostTotal = additionalCosts.reduce(
    (total, cost) => total + cost.amount,
    0
  );

  return (
    <section className="space-y-4 border-t pt-5">
      <div>
        <h3 className="font-semibold">Biaya Produksi Tambahan</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Masukkan biaya di luar bahan baku.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="costName">Jenis Biaya</Label>
        <select
          id="costName"
          value={selectedCostName}
          onChange={(event) => onSelectedCostChange(event.target.value)}
          disabled={availableCosts.length === 0}
          className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50 sm:h-9"
        >
          <option value="">
            {availableCosts.length === 0
              ? 'Semua biaya sudah ditambahkan'
              : 'Pilih jenis biaya'}
          </option>
          {availableCosts.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="costAmount">Nominal Biaya</Label>
        <Input
          id="costAmount"
          type="number"
          inputMode="numeric"
          min="1"
          step="any"
          placeholder="Contoh: 50000"
          value={costAmount}
          onChange={(event) => onCostAmountChange(event.target.value)}
          aria-invalid={costAmountInvalid}
          aria-describedby={
            costAmountInvalid ? 'costAmount-error' : undefined
          }
          className="h-11 sm:h-9"
        />
        {costAmountInvalid && (
          <p
            id="costAmount-error"
            role="alert"
            className="text-xs text-destructive"
          >
            Nominal biaya harus lebih dari 0.
          </p>
        )}
      </div>

      <Button
        type="button"
        variant="outline"
        className="h-11 w-full sm:h-9"
        disabled={!canAddCost}
        onClick={onAddCost}
      >
        <Plus aria-hidden="true" className="mr-2 size-4" />
        Tambah Biaya
      </Button>

      {additionalCosts.map((cost) => (
        <div
          key={cost.name}
          className="flex items-center justify-between gap-3 rounded-lg border p-3"
        >
          <div>
            <p className="font-medium">{cost.name}</p>
            <p className="text-sm font-semibold">
              {formatRupiah(cost.amount)}
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 shrink-0 sm:size-9"
            onClick={() => onRemoveCost(cost.name)}
            aria-label={`Hapus biaya ${cost.name}`}
          >
            <Trash2 aria-hidden="true" className="size-4 text-destructive" />
          </Button>
        </div>
      ))}

      {additionalCosts.length > 0 && (
        <div className="flex justify-between border-t pt-3 font-semibold">
          <span>Total Biaya Tambahan</span>
          <span>{formatRupiah(additionalCostTotal)}</span>
        </div>
      )}
    </section>
  );
}
