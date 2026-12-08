import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

import type { PaymentStatus, Transaction, TransactionType } from '@/types/transaction';

const editTransactionSchema = z.object({
  type: z.enum(['penjualan', 'pembelian-bahan', 'pengeluaran']),
  date: z.string().min(1, 'Tanggal wajib diisi'),
  description: z.string().min(1, 'Deskripsi wajib diisi'),
  amount: z
    .number('Jumlah wajib diisi')
    .positive('Jumlah harus lebih dari 0'),
  status: z.enum(['lunas', 'menunggu']),
});

type EditFormValues = z.infer<typeof editTransactionSchema>;

interface EditTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: Transaction | null;
  onSave: (updated: Transaction) => void;
}

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: 'penjualan', label: 'Penjualan' },
  { value: 'pembelian-bahan', label: 'Pembelian Bahan' },
  { value: 'pengeluaran', label: 'Pengeluaran' },
];

const STATUS_OPTIONS: { value: PaymentStatus; label: string }[] = [
  { value: 'lunas', label: 'Lunas' },
  { value: 'menunggu', label: 'Menunggu' },
];

export function EditTransactionDialog({
  open,
  onOpenChange,
  transaction,
  onSave,
}: EditTransactionDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<EditFormValues>({
    resolver: zodResolver(editTransactionSchema),
    values: transaction
      ? {
          type: transaction.type,
          date: transaction.date.slice(0, 10),
          description: transaction.description,
          amount: transaction.amount,
          status: transaction.status ?? 'lunas',
        }
      : undefined,
  });

  // Reset form saat dialog dibuka / target berubah
  useEffect(() => {
    if (open && transaction) {
      reset({
        type: transaction.type,
        date: transaction.date.slice(0, 10),
        description: transaction.description,
        amount: transaction.amount,
        status: transaction.status ?? 'lunas',
      });
    }
  }, [open, transaction, reset]);

  function onSubmit(values: EditFormValues) {
    if (!transaction) return;
    onSave({
      ...transaction,
      type: values.type,
      date: values.date,
      description: values.description.trim(),
      amount: values.amount,
      status: values.status,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-semibold">
            Edit Transaksi
          </DialogTitle>
          <DialogDescription>
            Perbarui detail transaksi di bawah ini.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-type">Jenis Transaksi</Label>
            <select
              id="edit-type"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              {...register('type')}
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-date">Tanggal</Label>
              <Input id="edit-date" type="date" {...register('date')} />
              {errors.date && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.date.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-amount">Jumlah (Rp)</Label>
              <Input
                id="edit-amount"
                type="number"
                inputMode="numeric"
                min={1}
                step="any"
                placeholder="50000"
                {...register('amount', { valueAsNumber: true })}
              />
              {errors.amount && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.amount.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-description">Deskripsi</Label>
            <Input
              id="edit-description"
              placeholder="Contoh: Pelanggan: Budi Santoso"
              {...register('description')}
            />
            {errors.description && (
              <p role="alert" className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-status">Status Pembayaran</Label>
            <select
              id="edit-status"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              {...register('status')}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={!isDirty}
              className={cn(isDirty ? '' : 'opacity-50')}
            >
              Simpan Perubahan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
