// src/components/transaction-history/TransactionDetail.tsx
// Public API: menyusun komponen detail dari subfolder `detail/`
// dan mengekspor ulang tipe + mapper agar import lama tetap berfungsi.
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type {
  TransactionDetailData,
  TransactionDetailDialogProps,
  TransactionDetailProps,
} from '@/types/transaction';

import { TransactionActions } from './detail/TransactionActions';
import { TransactionInfo } from './detail/TransactionInfo';
import { TransactionItemList } from './detail/TransactionItemList';
import { TransactionRecordedNote } from './detail/TransactionRecordedNote';
import { TransactionDetailSkeleton } from './detail/TransactionDetailSkeleton';
import { TransactionSummary } from './detail/TransactionSummary';

export type { TransactionDetailData, TransactionDetailProps, TransactionDetailDialogProps };

// detail: content (bisa dipakai langsung di halaman/route sendiri)
// Mobile-first: satu kolom. lg: kiri = ringkasan + info, kanan = item.
// Area isi bisa di-scroll, tombol aksi selalu terlihat di bawah.
export function TransactionDetail({
  transaction,
  onEdit,
  onDelete,
  showActions,
}: TransactionDetailProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">
        <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
          <div className="flex min-w-0 flex-col gap-4 lg:border-r lg:pr-6">
            <TransactionSummary transaction={transaction} />
            <TransactionInfo transaction={transaction} />
            <TransactionRecordedNote transaction={transaction} />
          </div>
          <div className="min-w-0">
            <TransactionItemList transaction={transaction} />
          </div>
        </div>
      </div>

      <TransactionActions
        transaction={transaction}
        onEdit={onEdit}
        onDelete={onDelete}
        showActions={showActions}
      />
    </div>
  );
}

// detail: modal
// Mobile-first: bottom sheet (menempel di bawah, sudut atas membulat).
// lg: modal 2 kolom di tengah layar.
export function TransactionDetailDialog({
  open,
  onOpenChange,
  transaction,
  isLoading = false,
  onEdit,
  onDelete,
  showActions,
}: TransactionDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          'flex flex-col gap-0 overflow-hidden bg-card p-0',
          // ukuran
          'max-h-[90dvh] w-full max-w-none sm:max-w-none',
          'lg:max-h-[calc(100dvh-2rem)] lg:w-[calc(100%-2rem)] lg:max-w-4xl',
          // posisi: bottom sheet di mobile, tengah layar di lg
          'top-auto bottom-0 left-0 translate-x-0 translate-y-0 rounded-t-3xl rounded-b-none',
          'lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-2xl',
          // tombol close bawaan shadcn: bulat dengan latar secondary
          '[&>button]:top-4 [&>button]:right-4 [&>button]:flex [&>button]:size-11 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-secondary [&>button]:opacity-100 [&>button]:hover:bg-accent [&>button_svg]:size-5 lg:[&>button]:top-5 lg:[&>button]:right-6 lg:[&>button]:size-10'
        )}
      >
        <DialogHeader className="relative shrink-0 gap-0 px-4 pt-9 pr-16 pb-4 text-left lg:border-b lg:px-6 lg:py-5">
          <span
            aria-hidden
            className="absolute top-2.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-border lg:hidden"
          />
          <DialogTitle className="font-heading text-2xl font-semibold lg:text-3xl">
            Detail Transaksi
          </DialogTitle>
          <DialogDescription className="sr-only">
            Rincian lengkap transaksi ini.
          </DialogDescription>
        </DialogHeader>

        {isLoading || !transaction ? (
          <TransactionDetailSkeleton />
        ) : (
          <TransactionDetail
            transaction={transaction}
            onEdit={onEdit}
            onDelete={onDelete}
            showActions={showActions}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
