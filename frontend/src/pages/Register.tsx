import { RegisterForm } from '@/components/login/RegisterForm';
import { BackgroundBlobs } from '@/components/register/BackgroundBlobs';
import { BrandLogo } from '@/components/register/BrandLogo';
import { FeatureHighlights } from '@/components/register/FeatureHighlights';
import { type JSX } from 'react';

function HeroSection(): JSX.Element {
  return (
    <section className="relative flex flex-col px-[7%] py-6 lg:py-8">
      <BackgroundBlobs />

      {/* Brand */}
      <BrandLogo className="relative z-10" />

      {/* Headline */}
      <div className="relative z-10 mt-6 max-w-[600px] lg:mt-8">
        <h1 className="font-heading text-[32px] font-semibold leading-[1.05] text-foreground lg:text-[44px]">
          Kelola dapur Anda
          <br />
          dengan{' '}
          <span className="italic text-warning">lebih cerdas</span>
        </h1>
        <p className="mt-3 max-w-[600px] text-[15px] leading-[1.6] text-muted-foreground">
          Pencatatan kas, HPP resep, dan stok — dalam satu aplikasi yang mudah
          digunakan.
        </p>
      </div>

      {/* Ilustrasi dapur (SVG asli, antara deskripsi & fitur) */}
      <div className="relative z-10 mx-auto mt-4 hidden w-full max-w-[600px] sm:block">
        <img
          src="/kitchen-illustration.svg"
          alt="Ilustrasi dapur Dapur Fiku dengan chef hat, resep, panci, sayuran dan peralatan dapur"
          className="h-auto max-h-[32vh] w-full object-contain"
          loading="lazy"
        />
      </div>

      {/* Fitur */}
      <div className="relative z-10 mt-4">
        <FeatureHighlights />
      </div>
    </section>
  );
}

function Register(): JSX.Element {
  return (
    <div className="relative min-h-svh w-full bg-background text-foreground lg:h-svh lg:overflow-hidden">
      <div className="mx-auto grid min-h-svh w-full max-w-[1440px] grid-cols-1 lg:h-full lg:min-h-0 lg:grid-cols-[3fr_2fr]">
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

          <div className="mx-auto w-full max-w-[550px]">
            <RegisterForm />
          </div>

          <footer className="mt-4 border-t border-border pt-3 text-center text-xs text-muted-foreground">
            © 2026 Dapur Fiku. Hak cipta dilindungi.
          </footer>
        </main>
      </div>
    </div>
  );
}

export default Register;
