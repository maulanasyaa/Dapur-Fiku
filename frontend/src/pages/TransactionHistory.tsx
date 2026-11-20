import AppSidebar from '@/components/sidebar/AppSidebar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Package,
  Receipt,
  ShoppingCart,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { type DateRange } from 'react-day-picker';

// type
interface PopoverComponentProps {
  openPopover: boolean;
  setOpenPopover: (open: boolean) => void;
  popoverTriggerName: string | ReactNode;
  popoverContent: ReactNode;
  icon: ReactNode;
  triggerClassName?: string;
}

interface CategoryPopoverContentProps {
  value?: string[];
  onValueChange?: (value: string[]) => void;
}

interface CalendarRangeSingleMonthProps {
  value?: DateRange;
  onValueChange?: (value: DateRange | undefined) => void;
}

// popover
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

// calendar range single month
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

// category popover content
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

function TransactionHistory() {
  // date
  const [openDate, setOpenDate] = useState<boolean>(false);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const dateTriggerName =
    dateRange?.from && dateRange.to
      ? `${format(dateRange.from, 'd MMM yyyy', { locale: id })} - ${format(dateRange.to, 'd MMM yyyy', { locale: id })}`
      : dateRange?.from
        ? format(dateRange.from, 'd MMM yyyy', { locale: id })
        : 'Semua Tanggal';

  // category
  const [openCategory, setOpenCategory] = useState<boolean>(false);
  const [categories, setCategories] = useState<string[]>(['all']);
  const selectedCategories = CATEGORIES.filter((item) =>
    categories.includes(item.value)
  );

  const activeCategory =
    categories.length === 1 ? selectedCategories[0] : undefined;

  const categoryTriggerName = categories.includes('all')
    ? 'Semua Kategori'
    : categories.length === 1
      ? activeCategory?.label
      : `${categories.length} Kategori`;

  return (
    <AppSidebar>
      <div className="mx-auto w-full max-w-md px-4 py-4 sm:max-w-xl lg:max-w-6xl lg:px-8 lg:py-8">
        <header className="mb-4 lg:mb-8 flex flex-col">
          <h1 className="font-heading text-3xl font-semibold lg:text-5xl">
            Riwayat Transaksi
          </h1>
          <p className="mt-1 text-muted-foreground">
            Lihat semua transaksi Anda di sini
          </p>

          <div className="flex flex-row gap-2">
            {/* popover calendar */}
            <PopoverComponent
              openPopover={openDate}
              setOpenPopover={setOpenDate}
              popoverTriggerName={dateTriggerName}
              popoverContent={
                <CalendarRangeSingleMonth
                  value={dateRange}
                  onValueChange={setDateRange}
                />
              }
              icon={<CalendarIcon className="h-4 w-4" />}
            />

            {/* popover semua kategori */}
            <PopoverComponent
              openPopover={openCategory}
              setOpenPopover={setOpenCategory}
              icon={<LayoutGrid className="h-4 w-4" />}
              triggerClassName={activeCategory?.className}
              popoverTriggerName={categoryTriggerName}
              popoverContent={
                <CategoryPopoverContent
                  value={categories}
                  onValueChange={setCategories}
                />
              }
            />
          </div>
        </header>

        <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 shadow-sm">
          <p>Fitur ini masih dalam pengembangan.</p>
        </div>
      </div>
    </AppSidebar>
  );
}

export default TransactionHistory;
