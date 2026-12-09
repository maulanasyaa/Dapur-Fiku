import ManualPanel from '@/components/transactions/ManualPanel';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { TransactionDetailData } from '@/types/transaction';

interface EditTransactionDialogProps {
  /** null = dialog tertutup */
  transaction: TransactionDetailData | null;
  onClose: () => void;
  onSaved: () => void;
}

/** Dialog edit: memakai form Mode Manual yang sama dengan Catat Transaksi. */
export function EditTransactionDialog({
  transaction,
  onClose,
  onSaved,
}: EditTransactionDialogProps) {
  return (
    <Dialog
      open={transaction !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-semibold">
            Edit Transaksi
          </DialogTitle>
          <DialogDescription>
            Perbarui detail transaksi di bawah ini.
          </DialogDescription>
        </DialogHeader>

        {transaction && (
          <ManualPanel transaction={transaction} onSaved={onSaved} />
        )}
      </DialogContent>
    </Dialog>
  );
}
