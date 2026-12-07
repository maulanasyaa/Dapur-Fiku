import loginImage from '@/assets/images/login-image.jpg';
import { LoginForm } from '@/components/login/LoginForm';
import { BackgroundBlobs } from '@/components/register/BackgroundBlobs';
import { BrandLogo } from '@/components/register/BrandLogo';
import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Calculator,
  Heart,
  Mic,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { type JSX } from 'react';

const FEATURES: ReadonlyArray<{ icon: LucideIcon; label: string }> = [
  { icon: Mic, label: 'Catat transaksi dengan suara, tanpa sentuh layar' },
  { icon: Calculator, label: 'Penyesuaian otomatis saat harga bahan baku berubah' },
  { icon: ShieldCheck, label: 'Laporan laba rugi dalam bentuk tabel' },
];

const TESTIMONIAL = {
  quote:
    'Sejak menghitung HPP otomatis per gramatur, margin Chiffon Pandan kami naik dari 35% menjadi 58%.',
  name: 'Bu Ratna Hardjono',
  role: 'Pendiri, Pandan & Co. Artisan Bakery',
} as const;

const CURRENT_YEAR = new Date().getFullYear();

function BakeryHeroImage(): JSX.Element {
  return (
    <figure className="relative w-full max-w-[850px] overflow-hidden rounded-[22px]">
      <img
        src={loginImage}
        alt="Ruang kerja bakery artisanal dengan roti sourdough dan peralatan dapur"
        width={1200}
        height={800}
        fetchPriority="high"
        decoding="async"
        className="h-[180px] w-full object-cover lg:h-[210px]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent"
      />
      <figcaption className="absolute bottom-3.5 left-4 flex items-center gap-2 rounded-full bg-black/35 px-3 py-1.5 text-white backdrop-blur-sm">
        <BookOpen aria-hidden="true" className="size-4" />
        <span className="text-xs font-semibold">Smart F&B Management</span>
      </figcaption>
    </figure>
  );
}

function TestimonialCard(): JSX.Element {
  return (
    <figure className="max-w-[850px] rounded-[20px] border border-border bg-card p-4 shadow-md">
      <blockquote>
        <p className="font-heading text-base italic leading-relaxed text-foreground">
          “{TESTIMONIAL.quote}”
        </p>
      </blockquote>
      <figcaption className="mt-3 flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-full bg-accent text-primary">
          <UserRound className="size-5" aria-hidden />
        </span>
        <span>
          <span className="block text-sm font-semibold text-foreground">
            {TESTIMONIAL.name}
          </span>
          <span className="block text-sm text-muted-foreground">
            {TESTIMONIAL.role}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

function FeatureHighlights(): JSX.Element {
  return (
    <ul className="flex max-w-[850px] flex-col gap-3 sm:flex-row sm:gap-4">
      {FEATURES.map(({ icon: Icon, label }, i) => (
        <li key={label} className="flex flex-1 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
            <Icon className="size-5" aria-hidden />
          </span>
          <span className="text-sm font-medium leading-snug text-foreground">
            {label}
          </span>
          {i < FEATURES.length - 1 && (
            <span className="hidden w-px self-stretch bg-border sm:block" />
          )}
        </li>
      ))}
    </ul>
  );
}

function HeroSection(): JSX.Element {
  return (
    <section className="relative flex flex-col px-[6%] py-9 lg:py-11">
      <BackgroundBlobs />

      {/* Brand */}
      <BrandLogo className="relative z-10" />

      {/* Headline */}
      <div className="relative z-10 mt-8 max-w-[620px]">
        <h1 className="font-heading text-[40px] font-semibold leading-[1.1] text-foreground lg:text-[48px]">
          Presisi buku kas,{' '}
          <span className="italic text-warning">mudah dilakukan</span>
        </h1>
      </div>

      {/* Gambar bakery */}
      <div className="relative z-10 mt-7">
        <BakeryHeroImage />
      </div>

      {/* Testimoni */}
      <div className="relative z-10 mt-6">
        <TestimonialCard />
      </div>

      {/* Fitur */}
      <div className="relative z-10 mt-6">
        <FeatureHighlights />
      </div>
    </section>
  );
}

function Login(): JSX.Element {
  return (
    <div className="relative min-h-svh overflow-hidden bg-background text-foreground">
      <div className="mx-auto grid min-h-svh max-w-[1440px] grid-cols-1 lg:grid-cols-[62%_38%]">
        {/* Hero — hidden di mobile */}
        <div className="hidden lg:block">
          <HeroSection />
        </div>

        {/* Form */}
        <main className="relative flex flex-col justify-center bg-muted px-5 py-6 lg:px-10">
          {/* Brand compact untuk mobile */}
          <div className="mb-4 lg:hidden">
            <BrandLogo />
          </div>

          <div className="mx-auto w-full max-w-[500px]">
            <LoginForm />
          </div>

          <footer className="mt-4 flex flex-col items-center gap-0.5 border-t border-border pt-3 text-center text-xs text-muted-foreground">
            <small>© {CURRENT_YEAR} Dapur Fiku. Hak cipta dilindungi.</small>
            <small className="inline-flex items-center gap-1">
              Dibuat dengan
              <Heart
                role="img"
                aria-label="cinta"
                className="size-3.5 fill-destructive text-destructive"
              />
              oleh A26-CS073
            </small>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default Login;
