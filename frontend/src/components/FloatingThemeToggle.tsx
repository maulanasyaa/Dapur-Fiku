import { Moon, Sun } from 'lucide-react';

import { useTheme } from '@/components/theme-provider';

interface FloatingThemeToggleProps {
  /** label aksi a11y, default sesuai bahasa */
  labelDark?: string;
  labelLight?: string;
}

/**
 * Tombol floating untuk mengganti light/dark mode.
 * - Native <button>, accessibel.
 * - aria-label menyebut AKSI (bukan state) — a11y best practice.
 * - Icon dekoratif (aria-hidden).
 * - mode "system" diterjemahkan ke tampilan aktual saat itu.
 */
export function FloatingThemeToggle({
  labelDark = 'Aktifkan mode gelap',
  labelLight = 'Aktifkan mode terang',
}: FloatingThemeToggleProps) {
  const { theme, setTheme } = useTheme();

  // Resolve: kalau "system", ikuti apa yang sedang tampil.
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const nextTheme = isDark ? 'light' : 'dark';

  return (
    <button
      type="button"
      aria-label={isDark ? labelLight : labelDark}
      aria-pressed={isDark}
      onClick={() => setTheme(nextTheme)}
      className="fixed bottom-4 right-4 z-50 flex size-11 items-center justify-center rounded-full border border-border bg-card text-card-foreground shadow-md transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
    >
      <Sun className="absolute size-5 transition-opacity motion-reduce:transition-none dark:opacity-0" aria-hidden />
      <Moon className="absolute size-5 transition-opacity motion-reduce:transition-none opacity-0 dark:opacity-100" aria-hidden />
    </button>
  );
}
