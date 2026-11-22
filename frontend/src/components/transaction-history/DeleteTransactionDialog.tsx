import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Trash2 } from 'lucide-react';
import type { Transaction } from '@/types/transaction';

import { formatRupiah } from './formatters';
import { TYPE_CONFIG } from './transactionConfig';

interface DeleteTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: Transaction | null;
  onConfirm: (transaction: Transaction) => void;
}

/**
 * Konfirmasi hapus transaksi — kritis & destruktif.
 * Best practice: pakai AlertDialog (role="alertdialog"), label deskriptif,
 * tombol aksi destruktif terpisah dari Batal.
 */
export function DeleteTransactionDialog({
  open,
  onOpenChange,
  transaction,
  onConfirm,
}: DeleteTransactionDialogProps) {
  if (!transaction) return null;

  const type = TYPE_CONFIG[transaction.type];
  const date = new Date(transaction.date);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia>
            <Trash2 className="text-destructive" aria-hidden />
          </AlertDialogMedia>
          <AlertDialogTitle>Hapus transaksi?</AlertDialogTitle>
          <AlertDialogDescription>
            Anda akan menghapus transaksi{' '}
            <span className="font-medium text-foreground">{type.label}</span>{' '}
            sebesar{' '}
            <span className="font-medium text-foreground">
              {formatRupiah(transaction.amount)}
            </span>{' '}
            pada {date.toLocaleDateString('id-ID')}. Tindakan ini tidak dapat
            dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => onConfirm(transaction)}
          >
            Hapus
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
