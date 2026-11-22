import loginImage from '@/assets/images/login-image.jpg';
import { LoginForm } from '@/components/login/LoginForm';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import type { LucideIcon } from 'lucide-react';
import { BookOpen, Heart, Mic, RotateCcwKey, Scale, Table } from 'lucide-react';
import { type JSX } from 'react';

/* ---------- Konten ---------- */

const FEATURES: ReadonlyArray<{ icon: LucideIcon; label: string }> = [
  { icon: Mic, label: 'Catat transaksi dengan suara, tanpa sentuh layar' },
  { icon: Scale, label: 'Penyesuaian otomatis saat harga bahan baku berubah' },
  { icon: Table, label: 'Laporan laba rugi dalam bentuk tabel' },
];

const TESTIMONIAL = {
  quote:
    'Sejak menghitung HPP otomatis per gramatur, margin Chiffon Pandan kami naik dari 35% menjadi 58%.',
  name: 'Bu Ratna Hardjono',
  role: 'Pendiri, Pandan & Co. Artisan Bakery',
} as const;

const CURRENT_YEAR = new Date().getFullYear();

/* ---------- Komponen ---------- */

function MobileIntro(): JSX.Element {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-5 pb-4 pt-6 text-center lg:hidden">
      <p className="bg-accent text-accent-foreground inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium">
        <span
          aria-hidden="true"
          className="size-2 rounded-full bg-emerald-600"
        />
        Buku kas & HPP digital
      </p>
      <h1 className="font-heading text-balance text-2xl">
        Masuk ke Dapur Anda
      </h1>
      <p className="text-muted-foreground text-pretty text-sm">
        Kelola kalkulasi HPP resep, pencatatan kas lewat suara, dan omzet harian
        dengan presisi.
      </p>
    </div>
  );
}

function DesktopIntro(): JSX.Element {
  return (
    <div className="hidden lg:block">
      <p className="font-heading text-3xl">Dapur Fiku</p>
      <p className="text-accent-foreground/70 mt-1 text-sm">
        Jurnal operasional dan finansial
      </p>
      <h1 className="font-heading mt-8 text-balance text-4xl leading-tight xl:text-5xl">
        Presisi buku kas, mudah dilakukan
      </h1>
    </div>
  );
}

function HeroImage(): JSX.Element {
  return (
    <figure className="relative mx-auto w-11/12 max-w-md overflow-hidden rounded-2xl lg:mx-0 lg:min-h-40 lg:w-full lg:max-w-none lg:flex-1">
      {/* Gambar dekoratif: isi alt dengan deskripsi nyata jika gambar membawa informasi. */}
      <img
        src={loginImage}
        alt=""
        width={1200}
        height={800}
        fetchPriority="high"
        decoding="async"
        className="h-32 w-full object-cover lg:absolute lg:inset-0 lg:h-full"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent"
      />
      <figcaption className="absolute bottom-3.5 left-4 flex items-center gap-2 text-white">
        <BookOpen aria-hidden="true" className="size-4" />
        <span className="text-xs font-semibold">Smart F&B Management</span>
      </figcaption>
    </figure>
  );
}

function Testimonial(): JSX.Element {
  return (
    <figure className="bg-card rounded-2xl p-5 shadow-sm">
      <blockquote>
        <p className="font-heading text-pretty text-lg leading-relaxed">
          “{TESTIMONIAL.quote}”
        </p>
      </blockquote>
      <figcaption className="mt-3 text-sm">
        <span className="font-semibold">{TESTIMONIAL.name}</span>
        <span className="text-muted-foreground block">{TESTIMONIAL.role}</span>
      </figcaption>
    </figure>
  );
}

function FeatureList(): JSX.Element {
  return (
    <ul className="flex flex-col items-start gap-2">
      {FEATURES.map(({ icon: Icon, label }) => (
        <li
          key={label}
          className="bg-card flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold shadow-sm"
        >
          <Icon
            aria-hidden="true"
            className="text-muted-foreground size-4 shrink-0"
          />
          {label}
        </li>
      ))}
    </ul>
  );
}

function PrivacyNote(): JSX.Element {
  return (
    <Card
      role="note"
      className="bg-secondary mt-5 flex w-11/12 max-w-md flex-row items-start gap-3 p-3 ring-0 lg:hidden"
    >
      <div className="bg-foreground/5 shrink-0 rounded-full p-1.5">
        <RotateCcwKey aria-hidden="true" className="size-4" />
      </div>
      <CardContent className="flex-1 p-0">
        <CardTitle className="text-sm">Formula dapur tetap rahasia</CardTitle>
        <p className="text-muted-foreground mt-1 text-sm">
          Resep, kalkulasi HPP, dan catatan omzet harian Anda otomatis
          terenkripsi dan hanya bisa diakses akun Anda.
        </p>
      </CardContent>
    </Card>
  );
}

function PageFooter(): JSX.Element {
  return (
    <footer className="text-muted-foreground mb-5 mt-8 flex flex-col items-center gap-0.5 px-4 text-center text-xs">
      <small>© {CURRENT_YEAR} Dapur Fiku. Hak cipta dilindungi.</small>
      <small className="inline-flex items-center gap-1">
        Dibuat dengan
        <Heart
          role="img"
          aria-label="cinta"
          className="size-3.5 fill-red-500 text-red-500"
        />
        oleh A26-CS073
      </small>
    </footer>
  );
}

/* ---------- Halaman ---------- */

function Login(): JSX.Element {
  return (
    <div className="bg-background text-foreground flex min-h-dvh flex-col lg:h-dvh lg:grid lg:grid-cols-[minmax(0,1.65fr)_minmax(360px,1fr)]">
      {/* Panel kiri: branding & info produk (≈62%) */}
      <aside className="flex flex-col items-center lg:bg-accent lg:text-accent-foreground lg:h-full lg:items-stretch lg:overflow-hidden lg:px-12 lg:py-10">
        <div className="flex w-full flex-col items-center justify-center gap-8 lg:mx-auto lg:max-w-3xl">
          <MobileIntro />
          <DesktopIntro />
          <HeroImage />
          <div className="hidden w-full flex-col gap-5 lg:flex">
            <Testimonial />
            <FeatureList />
          </div>
        </div>
      </aside>

      {/* Panel kanan: autentikasi (≈38%) */}
      <main className="flex flex-col lg:h-full lg:overflow-hidden lg:px-8">
        <div className="grid flex-1 place-items-center py-6">
          <LoginForm className="w-full max-w-xs" />
          <PrivacyNote />
        </div>
        <PageFooter />
      </main>
    </div>
  );
}

export default Login;
