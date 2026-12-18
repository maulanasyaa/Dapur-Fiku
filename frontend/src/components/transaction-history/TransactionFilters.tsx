import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import type { ReactNode } from 'react';
import type { DateRange } from 'react-day-picker';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

import { CATEGORY_FILTERS } from './transactionConfig';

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
    <Popover open={openPopover} onOpenChange={setOpenPopover}>
      <PopoverTrigger
        className={cn(
          'flex min-h-11 w-fit items-center gap-1.5 rounded-2xl px-2.5 py-2 text-sm font-medium transition-colors',
          'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          triggerClassName ?? 'bg-card text-card-foreground hover:bg-muted'
        )}
      >
        <span aria-hidden="true" className="shrink-0">
          {icon}
        </span>
        <span>{popoverTriggerName}</span>
        {openPopover ? (
          <ChevronUp aria-hidden="true" className="h-4 w-4 shrink-0" />
        ) : (
          <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0" />
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0 shadow-none ring-0">
        {popoverContent}
      </PopoverContent>
    </Popover>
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
    <div className="flex flex-col gap-2">
      <Calendar
        mode="range"
        selected={value}
        defaultMonth={value?.from}
        onSelect={onValueChange}
        className="rounded-lg border bg-card p-3 text-card-foreground shadow-md"
      />
      {value?.from && (
        <Button
          type="button"
          variant="ghost"
          className="h-11 w-full rounded-xl text-sm"
          onClick={() => onValueChange?.(undefined)}
        >
          Hapus tanggal
        </Button>
      )}
    </div>
  );
}

export interface CategoryPopoverContentProps {
  value?: string[];
  onValueChange?: (value: string[]) => void;
  onDone?: () => void;
}

export function CategoryPopoverContent({
  value = ['all'],
  onValueChange,
  onDone,
}: CategoryPopoverContentProps) {
  return (
    <div
      role="group"
      aria-label="Pilih kategori"
      className="flex min-w-56 flex-col gap-2 rounded-lg border bg-card p-3 text-card-foreground shadow-md"
    >
      {CATEGORY_FILTERS.map(
        ({ value: itemValue, label, icon: Icon, className }) => {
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
                'flex min-h-11 w-full items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors',
                'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                className,
                isSelected && 'ring-2 ring-primary/40'
              )}
            >
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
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
        }
      )}

      {onDone && (
        <Button
          type="button"
          variant="ghost"
          className="mt-1 h-11 w-full rounded-xl text-sm"
          onClick={onDone}
        >
          Selesai
        </Button>
      )}
    </div>
  );
}
