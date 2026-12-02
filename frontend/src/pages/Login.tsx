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
        className="h-[220px] w-full object-cover"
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
    <figure className="max-w-[850px] rounded-[20px] border border-[#EFE4D4] bg-white/90 p-6 shadow-[0_8px_24px_-12px_rgba(121,80,47,0.14)]">
      <blockquote>
        <p className="font-heading text-lg italic leading-relaxed text-[#5C3A21]">
          “{TESTIMONIAL.quote}”
        </p>
      </blockquote>
      <figcaption className="mt-4 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-[#F5E7D3] text-[#79502F]">
          <UserRound className="size-5" aria-hidden />
        </span>
        <span>
          <span className="block text-sm font-semibold text-[#5C3A21]">
            {TESTIMONIAL.name}
          </span>
          <span className="block text-sm text-[#8A6B52]">
            {TESTIMONIAL.role}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

function FeatureHighlights(): JSX.Element {
  return (
    <ul className="flex max-w-[850px] flex-col gap-4 sm:flex-row sm:gap-5">
      {FEATURES.map(({ icon: Icon, label }, i) => (
        <li key={label} className="flex flex-1 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F8DCA8] text-[#79502F]">
            <Icon className="size-5" aria-hidden />
          </span>
          <span className="text-sm font-medium leading-snug text-[#5C3A21]">
            {label}
          </span>
          {i < FEATURES.length - 1 && (
            <span className="hidden w-px self-stretch bg-[#E8D8C4] sm:block" />
          )}
        </li>
      ))}
    </ul>
  );
}

function HeroSection(): JSX.Element {
  return (
    <section className="relative flex flex-col px-[6%] py-10 lg:py-12">
      <BackgroundBlobs />

      {/* Brand */}
      <BrandLogo className="relative z-10" />

      {/* Headline */}
      <div className="relative z-10 mt-10 max-w-[620px]">
        <h1 className="font-heading text-[44px] font-semibold leading-[1.1] text-[#5C3A21] lg:text-[56px]">
          Presisi buku kas,{' '}
          <span className="italic text-[#C98A4B]">mudah dilakukan</span>
        </h1>
      </div>

      {/* Gambar bakery */}
      <div className="relative z-10 mt-8">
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
    <div className="relative min-h-svh bg-[#FAF5EF] text-foreground">
      <div className="mx-auto grid min-h-svh max-w-[1440px] grid-cols-1 lg:grid-cols-[62%_38%]">
        {/* Hero — hidden di mobile */}
        <div className="hidden lg:block">
          <HeroSection />
        </div>

        {/* Form */}
        <main className="relative flex flex-col justify-center bg-[#F7F1E9] px-5 py-8 lg:px-10">
          {/* Brand compact untuk mobile */}
          <div className="mb-6 lg:hidden">
            <BrandLogo />
          </div>

          <div className="mx-auto w-full max-w-[500px]">
            <LoginForm />
          </div>

          <footer className="mt-6 flex flex-col items-center gap-0.5 border-t border-[#E8D8C4] pt-4 text-center text-xs text-[#B8A48E]">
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
        </main>
      </div>
    </div>
  );
}

export default Login;
