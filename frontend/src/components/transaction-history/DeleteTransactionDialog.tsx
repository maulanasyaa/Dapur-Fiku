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
import { useState } from 'react';
import type { Transaction } from '@/types/transaction';

import { formatRupiah, formatShortDate } from './formatters';
import { TYPE_CONFIG } from './transactionConfig';

export type DeleteTarget = Pick<Transaction, 'id' | 'type' | 'date' | 'amount'>;

interface DeleteTransactionDialogProps {
  transaction: DeleteTarget;
  onClose: () => void;
  /** Melempar error jika gagal; pesannya ditampilkan di dialog. */
  onConfirm: (id: string) => Promise<void>;
}

/**
 * Konfirmasi hapus transaksi — kritis & destruktif.
 * Best practice: pakai AlertDialog (role="alertdialog"), label deskriptif,
 * tombol aksi destruktif terpisah dari Batal.
 */
export function DeleteTransactionDialog({
  transaction,
  onClose,
  onConfirm,
}: DeleteTransactionDialogProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const type = TYPE_CONFIG[transaction.type];

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await onConfirm(transaction.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus transaksi'
      );
      setDeleting(false);
    }
  };

  return (
    // Tidak bisa ditutup (Esc) selama proses berjalan.
    <AlertDialog open onOpenChange={(open) => !open && !deleting && onClose()}>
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
            pada {formatShortDate(transaction.date)}. Tindakan ini tidak dapat
            dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {transaction.type === 'pembelian-bahan' && (
          <p className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
            Stok bahan akan dikurangi sejumlah pembelian ini. Penghapusan bisa
            ditolak jika stok tidak mencukupi atau sudah disesuaikan manual.
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel className="h-11 sm:h-9" disabled={deleting}>
            Batal
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            className="h-11 sm:h-9"
            disabled={deleting}
            onClick={handleDelete}
          >
            {deleting ? 'Menghapus...' : 'Hapus'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
