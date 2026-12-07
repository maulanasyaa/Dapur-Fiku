import type { LucideIcon } from 'lucide-react';
import { AudioLines, Calculator, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Feature {
  icon: LucideIcon;
  title: string;
  desc: string;
}

const FEATURES: Feature[] = [
  { icon: AudioLines, title: 'Catat dengan suara', desc: 'Transaksi tanpa menyentuh layar' },
  { icon: Calculator, title: 'HPP otomatis', desc: 'Margin selalu terpantau' },
  { icon: ShieldCheck, title: 'Data aman', desc: 'Terenskripsi & privat' },
];

export function FeatureHighlights({ className }: { className?: string }) {
  return (
    <ul className={cn('flex flex-col gap-4 sm:flex-row sm:gap-5', className)}>
      {FEATURES.map(({ icon: Icon, title, desc }, i) => (
        <li key={title} className="flex flex-1 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
            <Icon className="size-5" aria-hidden />
          </span>
          <span>
            <span className="block text-sm font-semibold text-foreground">
              {title}
            </span>
            <span className="block text-sm text-muted-foreground">{desc}</span>
          </span>
          {i < FEATURES.length - 1 && (
            <span className="hidden w-px self-stretch bg-border sm:block" />
          )}
        </li>
      ))}
    </ul>
  );
}
