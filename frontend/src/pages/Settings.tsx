import { useState } from 'react';
import { toast } from 'sonner';

import AppSidebar from '@/components/sidebar/AppSidebar';
import { ProfileDialog } from '@/components/sidebar/ProfileDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useTheme } from '@/components/theme-provider';
import { useUserProfile } from '@/providers/user-profile';
import { useAppPreferences, type CurrencyCode } from '@/providers/app-preferences';
import type { UserProfile } from '@/providers/user-profile';

import UserIcon from '@/assets/images/user-icon.png';

const CURRENCIES: CurrencyCode[] = ['IDR', 'USD', 'MYR', 'SGD'];
const DATE_FORMATS = [
  { value: 'dd MMM yyyy', label: '12 Nov 2026' },
  { value: 'yyyy-MM-dd', label: '2026-11-12' },
  { value: 'dd/MM/yyyy', label: '12/11/2026' },
];

export default function Settings() {
  const { profile, updateProfile } = useUserProfile();
  const { theme, setTheme } = useTheme();
  const { currency, dateFormat, setCurrency, setDateFormat } = useAppPreferences();

  const [profileOpen, setProfileOpen] = useState(false);
  const [autoStock, setAutoStock] = useState(false);
  const [lowStockWarning, setLowStockWarning] = useState(true);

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

  const themes = [
    { value: 'light' as const, label: 'Terang' },
    { value: 'dark' as const, label: 'Gelap' },
    { value: 'system' as const, label: 'Ikuti Sistem' },
  ];

  return (
    <AppSidebar>
      <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8">
          <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
            Pengaturan
          </h1>
          <p className="mt-2 text-muted-foreground">
            Kelola profil, preferensi aplikasi, dan opsi stok Anda.
          </p>
        </header>

        <div className="space-y-6">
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
                <div className="flex items-center gap-4">
                  <Avatar className="size-12">
                    <AvatarImage src={profile.avatar ?? UserIcon} alt="Foto profil" />
                    <AvatarFallback>
                      {profile.displayName
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((p) => p[0]?.toUpperCase())
                        .join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{profile.displayName}</p>
                    <p className="text-sm text-muted-foreground">
                      {profile.email}
                    </p>
                    {profile.bio && (
                      <p className="text-sm text-muted-foreground">
                        {profile.bio}
                      </p>
                    )}
                  </div>
                </div>
                <Button variant="outline" onClick={() => setProfileOpen(true)}>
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
                Tampilan dan format yang Anda sukai.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label className="mb-2 block">Tema</Label>
                <div className="flex flex-wrap gap-2">
                  {themes.map((t) => (
                    <Button
                      key={t.value}
                      type="button"
                      variant={theme === t.value ? 'default' : 'outline'}
                      onClick={() => setTheme(t.value)}
                    >
                      {t.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="settings-currency">Mata Uang</Label>
                  <select
                    id="settings-currency"
                    value={currency}
                    onChange={(e) => {
                      setCurrency(e.target.value);
                      toast.success('Mata uang diperbarui');
                    }}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="settings-date">Format Tanggal</Label>
                  <select
                    id="settings-date"
                    value={dateFormat}
                    onChange={(e) => {
                      setDateFormat(e.target.value);
                      toast.success('Format tanggal diperbarui');
                    }}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {DATE_FORMATS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ===== Stok ===== */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-xl">Stok</CardTitle>
              <CardDescription>
                Pengaturan yang memengaruhi manajemen stok bahan baku.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Label className="font-medium">
                    Kurangi stok otomatis
                  </Label>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Catat pengurangan stok saat produksi dan penambahan saat
                    pembelian bahan.
                  </p>
                </div>
                <Switch
                  checked={autoStock}
                  onCheckedChange={(v) => {
                    setAutoStock(v);
                    toast.success(
                      v ? 'Stok otomatis aktif' : 'Stok otomatis nonaktif'
                    );
                  }}
                />
              </div>

              <div className="flex items-start justify-between gap-4">
                <div>
                  <Label className="font-medium">Peringatan stok menipis</Label>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Tampilkan peringatan saat stok bahan baku di bawah ambang
                    batas.
                  </p>
                </div>
                <Switch
                  checked={lowStockWarning}
                  onCheckedChange={(v) => {
                    setLowStockWarning(v);
                    toast.success(
                      v ? 'Peringatan diaktifkan' : 'Peringatan nonaktif'
                    );
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </div>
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
