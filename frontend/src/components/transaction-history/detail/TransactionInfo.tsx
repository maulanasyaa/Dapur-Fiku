import type { ReactNode } from 'react';
import {
  Calendar,
  FileText,
  Megaphone,
  SquareCheck,
  Tag,
  User,
  type LucideIcon,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import type { TransactionDetailData } from '@/types/transaction';

import { getCategoryLabel, STATUS_CONFIG } from '../transactionConfig';
import { formatShortDate, formatTime } from '../formatters';

const SOURCE_LABELS: Record<string, string> = {
  voice: 'Suara',
  manual: 'Manual',
};

function Pill({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium',
        className
      )}
    >
      {children}
    </span>
  );
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="flex shrink-0 items-center gap-3 text-foreground">
        <Icon aria-hidden className="size-[18px] text-muted-foreground" />
        {label}
      </dt>
      <dd className="min-w-0 text-right font-medium break-words">{children}</dd>
    </div>
  );
}

export function TransactionInfo({
  transaction,
}: {
  transaction: TransactionDetailData;
}) {
  const status =
    transaction.paymentStatus && STATUS_CONFIG[transaction.paymentStatus];

  return (
    <dl className="flex flex-col divide-y-0 border-t pt-3">
      <DetailRow icon={Calendar} label="Tanggal">
        {formatShortDate(transaction.date)} •{' '}
        {formatTime(transaction.createdAt)}
      </DetailRow>
      {transaction.customerName && (
        <DetailRow icon={User} label="Pelanggan">
          {transaction.customerName}
        </DetailRow>
      )}
      <DetailRow icon={Megaphone} label="Sumber">
        <Pill className="bg-secondary text-secondary-foreground">
          {SOURCE_LABELS[transaction.source] ?? transaction.source}
        </Pill>
      </DetailRow>
      {status && (
        <DetailRow icon={SquareCheck} label="Status Pembayaran">
          <Pill className={status.badge}>{status.label}</Pill>
        </DetailRow>
      )}
      <DetailRow icon={Tag} label="Kategori">
        <span>{getCategoryLabel(transaction.category)}</span>
      </DetailRow>
      {transaction.description && (
        <DetailRow icon={FileText} label="Deskripsi">
          {transaction.description}
        </DetailRow>
      )}
    </dl>
  );
}
