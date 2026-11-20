import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

import type { TransactionDetailData } from '@/types/transaction';

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});
const quantityFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 3,
});

export const formatRupiah = (value: number) =>
  `Rp ${rupiahFormatter.format(value)}`;
export const formatQuantity = (value: number) => quantityFormatter.format(value);

// `date` bertipe DATE: pakai parseISO agar tidak bergeser zona waktu.
export const formatShortDate = (date: string) =>
  format(parseISO(date), 'd MMM yyyy', { locale: id });
export const formatTime = (timestamp: string) =>
  format(new Date(timestamp), 'HH:mm');
export const formatDateTime = (timestamp: string) =>
  format(new Date(timestamp), 'd MMM yyyy • HH:mm', { locale: id });

// Date helper untuk daftar (menerima Date).
export const formatListDate = (date: Date) =>
  format(date, 'd MMM yyyy', { locale: id });
export const formatListTime = (date: Date) => format(date, 'HH:mm');

// Label zona waktu Indonesia dari offset perangkat (WIB/WITA/WIT).
export function getTimeZoneLabel(timestamp: string) {
  switch (-new Date(timestamp).getTimezoneOffset()) {
    case 420:
      return 'WIB';
    case 480:
      return 'WITA';
    case 540:
      return 'WIT';
    default:
      return '';
  }
}

export function getTotal({ items, totalAmount }: TransactionDetailData) {
  if (items.length > 0) {
    return items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  }
  return totalAmount ?? 0;
}
