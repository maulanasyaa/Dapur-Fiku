import { Pencil, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type {
  TransactionDetailData,
  TransactionDetailProps,
} from '@/types/transaction';

export function TransactionActions({
  transaction,
  onEdit,
  onDelete,
  showActions = true,
}: TransactionDetailProps) {
  if (!showActions) return null;

  return (
    <div className="flex shrink-0 gap-3 border-t bg-card px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:justify-end lg:px-6 lg:pb-4">
      <Button
        variant="outline"
        className="h-12 flex-1 rounded-full text-base lg:h-11 lg:flex-none lg:px-8"
        onClick={() => onEdit?.(transaction)}
      >
        <Pencil className="size-4" />
        Edit
      </Button>
      <Button
        variant="destructive"
        className="h-12 flex-1 rounded-full bg-expense text-base text-expense-foreground hover:bg-expense/90 lg:h-11 lg:flex-none lg:px-8"
        onClick={() => onDelete?.(transaction)}
      >
        <Trash2 className="size-4" />
        Hapus
      </Button>
    </div>
  );
}
