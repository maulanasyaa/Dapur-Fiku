import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Monitor, Moon, RotateCcw, Sun } from 'lucide-react';
import { toast } from 'sonner';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { ProfileDialog } from '@/components/sidebar/ProfileDialog';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useTheme } from '@/components/theme-provider';
import { useUserProfile } from '@/providers/user-profile';
import {
  useAppPreferences,
  type CurrencyCode,
} from '@/providers/app-preferences';
import type { UserProfile } from '@/providers/user-profile';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

import UserIcon from '@/assets/images/user-icon.png';

const CURRENCIES: { value: CurrencyCode; label: string }[] = [
  { value: 'IDR', label: 'IDR — Rupiah Indonesia' },
  { value: 'USD', label: 'USD — Dolar Amerika' },
  { value: 'MYR', label: 'MYR — Ringgit Malaysia' },
  { value: 'SGD', label: 'SGD — Dolar Singapura' },
  { value: 'JPY', label: 'JPY — Yen Jepang' },
];

const DATE_FORMATS = [
  { value: 'dd MMM yyyy', label: '12 Nov 2026' },
  { value: 'yyyy-MM-dd', label: '2026-11-12' },
  { value: 'dd/MM/yyyy', label: '12/11/2026' },
];

const THEMES = [
  { value: 'light' as const, label: 'Terang', icon: Sun },
  { value: 'dark' as const, label: 'Gelap', icon: Moon },
  { value: 'system' as const, label: 'Ikuti Sistem', icon: Monitor },
];

export default function Settings() {
  useDocumentTitle('Pengaturan — Dapur Fiku');

  const { profile, updateProfile } = useUserProfile();
  const { theme, setTheme } = useTheme();
  const {
    currency,
    dateFormat,
    lowStockAlerts,
    setCurrency,
    setDateFormat,
    setLowStockAlerts,
    resetPreferences,
  } = useAppPreferences();

  const [profileOpen, setProfileOpen] = useState(false);

  const initials = profile.displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const isDefault =
    currency === 'IDR' && dateFormat === 'dd MMM yyyy' && lowStockAlerts;

  async function handleSaveProfile(updated: UserProfile) {
    try {
      await updateProfile(updated);
      setProfileOpen(false);
      toast.success('Profil diperbarui');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Gagal menyimpan profil'
      );
    }
  }

  function handleResetPreferences() {
    resetPreferences();
    toast.success('Preferensi dikembalikan ke default');
  }

  return (
    <AppSidebar>
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <header>
          <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
            Pengaturan
          </h1>
          <p className="mt-2 text-muted-foreground">
            Kelola profil, preferensi aplikasi, dan opsi stok Anda.
          </p>
        </header>

        {/* ===== Profil ===== */}
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-xl">Profil</CardTitle>
            <CardDescription>
              Informasi diri yang tampil di aplikasi.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <Avatar className="size-14 shrink-0">
                  <AvatarImage
                    src={profile.avatar ?? UserIcon}
                    alt="Foto profil"
                  />
                  <AvatarFallback>{initials || '?'}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="font-medium break-words">
                    {profile.displayName || 'Tanpa nama'}
                  </p>
                  <p className="text-sm break-all text-muted-foreground">
                    {profile.email}
                  </p>
                  {profile.bio && (
                    <p className="mt-1 text-sm break-words text-muted-foreground">
                      {profile.bio}
                    </p>
                  )}
                </div>
              </div>
              <Button
                variant="outline"
                className="h-11 w-full sm:h-9 sm:w-auto"
                onClick={() => setProfileOpen(true)}
              >
                Edit Profil
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ===== Preferensi ===== */}
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-xl">
              Preferensi Aplikasi
            </CardTitle>
            <CardDescription>
              Tampilan dan format yang Anda sukai. Perubahan langsung tersimpan
              di perangkat ini.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label id="theme-label" className="mb-2 block">
                Tema
              </Label>
              <div
                role="group"
                aria-labelledby="theme-label"
                className="flex flex-wrap gap-2"
              >
                {THEMES.map((item) => {
                  const Icon = item.icon;
                  const active = theme === item.value;
                  return (
                    <Button
                      key={item.value}
                      type="button"
                      variant={active ? 'default' : 'outline'}
                      aria-pressed={active}
                      onClick={() => setTheme(item.value)}
                      className="h-11 sm:h-9"
                    >
                      <Icon className="mr-2 size-4" aria-hidden />
                      {item.label}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="settings-currency">Mata Uang</Label>
                <select
                  id="settings-currency"
                  value={currency}
                  onChange={(event) => {
                    setCurrency(event.target.value as CurrencyCode);
                    toast.success('Mata uang diperbarui');
                  }}
                  className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm sm:h-10"
                >
                  {CURRENCIES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  Dipakai untuk semua tampilan nominal.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-date">Format Tanggal</Label>
                <select
                  id="settings-date"
                  value={dateFormat}
                  onChange={(event) => {
                    setDateFormat(event.target.value);
                    toast.success('Format tanggal diperbarui');
                  }}
                  className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm sm:h-10"
                >
                  {DATE_FORMATS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  Dipakai di riwayat transaksi dan pergerakan stok.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                {isDefault
                  ? 'Semua preferensi masih memakai nilai default.'
                  : 'Ada preferensi yang sudah kamu ubah dari default.'}
              </p>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full sm:h-9 sm:w-auto"
                disabled={isDefault}
                onClick={handleResetPreferences}
              >
                <RotateCcw className="mr-2 size-4" aria-hidden />
                Kembalikan default
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ===== Stok ===== */}
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-xl">Stok</CardTitle>
            <CardDescription>
              Pengaturan yang memengaruhi tampilan manajemen stok bahan baku.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <label className="flex min-h-11 cursor-pointer items-start justify-between gap-4">
              <span>
                <span
                  id="low-stock-alerts-label"
                  className="block font-medium"
                >
                  Peringatan stok menipis
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  Tampilkan kartu peringatan stok kritis dan menipis di halaman
                  Bahan Baku &amp; Stok.
                </span>
              </span>
              <Switch
                aria-labelledby="low-stock-alerts-label"
                checked={lowStockAlerts}
                onCheckedChange={(value) => {
                  setLowStockAlerts(value);
                  toast.success(
                    value ? 'Peringatan stok diaktifkan' : 'Peringatan stok dinonaktifkan'
                  );
                }}
              />
            </label>

            <div className="rounded-lg border border-dashed bg-muted/40 p-4">
              <p className="text-sm text-muted-foreground">
                Stok bahan baku diperbarui otomatis setiap transaksi pembelian
                dan pemakaian. Ambang batas minimum diatur per bahan di halaman
                Bahan Baku &amp; Stok.
              </p>
              <Link
                to="/ingredient-stock"
                className={cn(buttonVariants({ variant: 'outline' }), 'mt-3 h-11 sm:h-9')}
              >
                Buka Bahan Baku &amp; Stok
                <ArrowRight className="ml-2 size-4" aria-hidden />
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>

      <ProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        profile={profile}
        onSave={handleSaveProfile}
      />
    </AppSidebar>
  );
}
