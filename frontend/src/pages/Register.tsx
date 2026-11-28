import { RegisterForm } from '@/components/login/RegisterForm';
import { BackgroundBlobs } from '@/components/register/BackgroundBlobs';
import { BrandLogo } from '@/components/register/BrandLogo';
import { FeatureHighlights } from '@/components/register/FeatureHighlights';
import { type JSX } from 'react';

function HeroSection(): JSX.Element {
  return (
    <section className="relative flex flex-col px-[7%] py-10 lg:py-12">
      <BackgroundBlobs />

      {/* Brand */}
      <BrandLogo className="relative z-10" />

      {/* Headline */}
      <div className="relative z-10 mt-12 max-w-[600px] lg:mt-16">
        <h1 className="font-heading text-[44px] font-semibold leading-[1.05] text-[#5C3A21] lg:text-[64px]">
          Kelola dapur Anda
          <br />
          dengan{' '}
          <span className="italic text-[#C98A4B]">lebih cerdas</span>
        </h1>
        <p className="mt-5 max-w-[600px] text-[18px] leading-[1.6] text-[#8A6B52]">
          Pencatatan kas, HPP resep, dan stok — dalam satu aplikasi yang mudah
          digunakan.
        </p>
      </div>

      {/* Ilustrasi dapur (SVG asli, antara deskripsi & fitur) */}
      <div className="relative z-10 mx-auto mt-8 hidden w-full max-w-[760px] sm:block lg:mt-10">
        <img
          src="/kitchen-illustration.svg"
          alt="Ilustrasi dapur Dapur Fiku dengan chef hat, resep, panci, sayuran dan peralatan dapur"
          className="h-auto w-full object-contain"
          loading="lazy"
        />
      </div>

      {/* Fitur */}
      <div className="relative z-10 mt-8">
        <FeatureHighlights />
      </div>
    </section>
  );
}

function Register(): JSX.Element {
  return (
    <div className="relative min-h-svh bg-[#FAF5EF] text-foreground">
      <div className="mx-auto grid min-h-svh max-w-[1440px] grid-cols-1 lg:grid-cols-[3fr_2fr]">
        {/* Hero — hidden di mobile */}
        <div className="hidden lg:block">
          <HeroSection />
        </div>

        {/* Form */}
        <main className="relative flex flex-col justify-center px-5 py-8 lg:px-10">
          {/* Brand compact untuk mobile */}
          <div className="mb-6 lg:hidden">
            <BrandLogo />
          </div>

          <div className="mx-auto w-full max-w-[550px]">
            <RegisterForm />
          </div>

          <footer className="mt-6 border-t border-[#E8D8C4] pt-4 text-center text-xs text-[#B8A48E]">
            © 2026 Dapur Fiku. Hak cipta dilindungi.
          </footer>
        </main>
      </div>
    </div>
  );
}

export default Register;
