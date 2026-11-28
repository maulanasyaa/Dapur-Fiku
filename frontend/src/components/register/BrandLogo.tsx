import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
}

/** Ikon chef hat SVG (ikon inline, bukan asset eksternal). */
export function ChefHatIcon({ className }: { className?: string }) {
  return (
    <svg
      width="72"
      height="72"
      viewBox="0 0 72 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M22 39C17 37 15 32 17 27
           C19 22 25 20 30 22
           C31 15 37 12 43 15
           C47 17 49 21 48 25
           C54 25 58 30 57 35
           C56 40 52 42 48 42
           V51H25V42C24 41 23 40 22 39Z"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M25 42H48" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M25 51H48" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function BrandLogo({ className, showWordmark = true }: BrandLogoProps) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <span className="flex size-11 items-center justify-center rounded-2xl bg-[#F8DCA8] text-[#79502F]">
        <ChefHatIcon className="size-7" />
      </span>
      {showWordmark && (
        <span className="text-base font-semibold tracking-tight text-[#5C3A21]">
          Dapur Fiku
        </span>
      )}
    </div>
  );
}
