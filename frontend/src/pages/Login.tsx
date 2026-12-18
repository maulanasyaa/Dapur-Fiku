import loginImage from '@/assets/images/login-image.jpg';
import { LoginForm } from '@/components/login/LoginForm';
import { BackgroundBlobs } from '@/components/register/BackgroundBlobs';
import { BrandLogo } from '@/components/register/BrandLogo';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Calculator,
  Heart,
  Mic,
  ShieldCheck,
} from 'lucide-react';
import { type JSX } from 'react';

const FEATURES: ReadonlyArray<{ icon: LucideIcon; label: string }> = [
  { icon: Mic, label: 'Catat transaksi dengan suara, tanpa sentuh layar' },
  { icon: Calculator, label: 'Penyesuaian otomatis saat harga bahan baku berubah' },
  { icon: ShieldCheck, label: 'Laporan laba rugi dalam bentuk tabel' },
];

const TESTIMONIAL = {
  quote:
    'Sejak menghitung HPP otomatis per porsi, margin menu utama kami naik dari 35% menjadi 58%.',
  name: 'Bu Ratna Hardjono',
  role: 'Pendiri, Warung Nusantara',
} as const;

const CURRENT_YEAR = new Date().getFullYear();

function KitchenHeroImage(): JSX.Element {
  return (
    <figure className="relative w-full max-w-[850px] overflow-hidden rounded-3xl">
      <img
        src={loginImage}
        alt="Dapur usaha kuliner dengan bahan segar dan peralatan masak"
        width={1200}
        height={800}
        fetchPriority="high"
        decoding="async"
        className="h-[180px] w-full object-cover object-[50%_58%] lg:h-[210px]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent"
      />
      <figcaption className="absolute bottom-3.5 left-4 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-white backdrop-blur-sm">
        <BookOpen aria-hidden="true" className="size-4" />
        <span className="text-sm font-semibold">Smart F&amp;B Management</span>
      </figcaption>
    </figure>
  );
}

function TestimonialCard(): JSX.Element {
  return (
    <figure className="max-w-[850px] rounded-3xl border border-border bg-card p-4 shadow-md">
      <blockquote>
        <p className="font-heading text-base italic leading-relaxed text-foreground">
          “{TESTIMONIAL.quote}”
        </p>
      </blockquote>
      <figcaption className="mt-3 flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary"
        >
          RH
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
        <p className="text-balance font-heading text-[40px] font-semibold leading-[1.1] text-foreground lg:text-[48px]">
          Presisi buku kas,{' '}
          <span className="block italic text-warning-foreground dark:text-warning">
            mudah dilakukan
          </span>
        </p>
      </div>

      {/* Gambar dapur */}
      <div className="relative z-10 mt-7">
        <KitchenHeroImage />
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
  useDocumentTitle('Masuk — Dapur Fiku');

  return (
    <div
      data-auth-page
      className="relative min-h-svh w-full overflow-hidden bg-background text-foreground"
    >
      <div className="mx-auto grid min-h-svh max-w-[1440px] grid-cols-1 lg:grid-cols-[62%_38%]">
        {/* Hero — hidden di mobile */}
        <div className="hidden lg:block">
          <HeroSection />
        </div>

        {/* Form */}
        <main className="relative flex flex-col justify-center bg-background px-5 pt-6 pb-20 lg:px-10 lg:py-6">
          <div className="mx-auto w-full max-w-[500px]">
            <LoginForm />
          </div>

          <footer className="mt-6 flex flex-col items-center gap-0.5 border-t border-border pt-3 text-center text-xs text-foreground/70">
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
