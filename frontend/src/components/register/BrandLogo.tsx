import { cn } from '@/lib/utils';

import LogoImage from '@/assets/images/logo-dapur-fiku.png';

interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
}

/** Brand: logo resmi Dapur Fiku (sama dengan sidebar) + wordmark. */
export function BrandLogo({ className, showWordmark = true }: BrandLogoProps) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <img
        src={LogoImage}
        alt="Dapur Fiku"
        width={254}
        height={256}
        className="size-11 rounded-full object-contain"
      />
      {showWordmark && (
        <span className="text-base font-semibold tracking-tight text-foreground">
          Dapur Fiku
        </span>
      )}
    </div>
  );
}
