import {
  Check,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Package,
  Receipt,
  ShoppingCart,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { DateRange } from 'react-day-picker';

import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  {
    value: 'all',
    label: 'Semua Kategori',
    icon: LayoutGrid,
    className: 'bg-muted text-foreground hover:bg-muted/70',
  },
  {
    value: 'penjualan',
    label: 'Penjualan',
    icon: ShoppingCart,
    className:
      'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-950 dark:text-green-400 dark:hover:bg-green-900',
  },
  {
    value: 'pembelian-bahan',
    label: 'Pembelian Bahan',
    icon: Package,
    className:
      'bg-orange-100 text-orange-700 hover:bg-orange-200 dark:bg-orange-950 dark:text-orange-400 dark:hover:bg-orange-900',
  },
  {
    value: 'pengeluaran',
    label: 'Pengeluaran',
    icon: Receipt,
    className:
      'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-950 dark:text-red-400 dark:hover:bg-red-900',
  },
] as const;

export interface PopoverComponentProps {
  openPopover: boolean;
  setOpenPopover: (open: boolean) => void;
  popoverTriggerName: string | ReactNode;
  popoverContent: ReactNode;
  icon: ReactNode;
  triggerClassName?: string;
}

export function PopoverComponent({
  openPopover,
  setOpenPopover,
  popoverTriggerName,
  popoverContent,
  icon,
  triggerClassName,
}: PopoverComponentProps) {
  return (
    <div
      className={cn(
        'mt-5 w-fit flex items-center gap-2 p-2 rounded-2xl',
        triggerClassName ?? 'bg-card text-card-foreground'
      )}
    >
      <Popover open={openPopover} onOpenChange={setOpenPopover}>
        {icon}
        <PopoverTrigger className="flex items-center gap-2 text-sm">
          {popoverTriggerName}
          {openPopover ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 shadow-none ring-0">
          {popoverContent}
        </PopoverContent>
      </Popover>
    </div>
  );
}

export interface CalendarRangeSingleMonthProps {
  value?: DateRange;
  onValueChange?: (value: DateRange | undefined) => void;
}

export function CalendarRangeSingleMonth({
  value,
  onValueChange,
}: CalendarRangeSingleMonthProps) {
  return (
    <Calendar
      mode="range"
      selected={value}
      defaultMonth={value?.from}
      onSelect={onValueChange}
      className="rounded-lg border bg-card p-3 text-card-foreground shadow-md"
    />
  );
}

export interface CategoryPopoverContentProps {
  value?: string[];
  onValueChange?: (value: string[]) => void;
}

export function CategoryPopoverContent({
  value = ['all'],
  onValueChange,
}: CategoryPopoverContentProps) {
  return (
    <div
      role="group"
      aria-label="Pilih kategori"
      className="flex min-w-56 flex-col gap-2 rounded-lg border bg-card p-3 text-card-foreground shadow-md"
    >
      {CATEGORIES.map(({ value: itemValue, label, icon: Icon, className }) => {
        const isSelected = value.includes(itemValue);
        const handleToggle = () => {
          if (itemValue === 'all') {
            onValueChange?.(['all']);
            return;
          }

          const withoutAll = value.filter((item) => item !== 'all');
          const nextValue = withoutAll.includes(itemValue)
            ? withoutAll.filter((item) => item !== itemValue)
            : [...withoutAll, itemValue];
          onValueChange?.(nextValue.length === 0 ? ['all'] : nextValue);
        };

        return (
          <button
            key={itemValue}
            type="button"
            role="checkbox"
            aria-checked={isSelected}
            onClick={handleToggle}
            className={cn(
              'flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              className,
              isSelected && 'ring-2 ring-primary/40'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1 text-left">{label}</span>
            <span
              aria-hidden="true"
              className={cn(
                'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                isSelected
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-muted-foreground/50 bg-background'
              )}
            >
              {isSelected && <Check className="h-3 w-3" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}


