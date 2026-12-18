import { RegisterForm } from '@/components/login/RegisterForm';
import { BackgroundBlobs } from '@/components/register/BackgroundBlobs';
import { BrandLogo } from '@/components/register/BrandLogo';
import { FeatureHighlights } from '@/components/register/FeatureHighlights';
import { KitchenIllustration } from '@/components/register/KitchenIllustration';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuth } from '@/providers/AuthContext';
import { type JSX } from 'react';
import { Navigate } from 'react-router-dom';

const CURRENT_YEAR = new Date().getFullYear();

function HeroSection(): JSX.Element {
  return (
    <section className="relative flex h-full flex-col justify-center px-[7%] py-6 lg:py-8">
      <BackgroundBlobs />

      {/* Brand */}
      <BrandLogo className="relative z-10" />

      {/* Headline */}
      <div className="relative z-10 mt-6 max-w-[600px] lg:mt-8">
        <p className="text-balance font-heading text-[32px] font-semibold leading-[1.05] text-foreground lg:text-[44px]">
          Kelola dapur Anda{' '}
          <span className="block italic text-warning-foreground dark:text-warning">
            dengan lebih cerdas
          </span>
        </p>
        <p className="mt-3 max-w-[600px] text-[15px] leading-[1.6] text-foreground/70">
          Pencatatan kas, HPP resep, dan stok — dalam satu aplikasi yang mudah
          digunakan.
        </p>
      </div>

      {/* Ilustrasi dapur (inline SVG, ikut tema terang/gelap) */}
      <div className="relative z-10 mx-auto mt-4 hidden w-full max-w-[580px] sm:block">
        <KitchenIllustration />
      </div>

      {/* Fitur */}
      <div className="relative z-10 mt-4">
        <FeatureHighlights />
      </div>
    </section>
  );
}

function Register(): JSX.Element {
  useDocumentTitle('Daftar — Dapur Fiku');
  const { user, isLoading } = useAuth();

  // Sudah login → jangan tampilkan form register.
  if (!isLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div
      data-auth-page
      className="relative min-h-svh w-full bg-background text-foreground"
    >
      <div className="mx-auto grid min-h-svh w-full max-w-[1440px] grid-cols-1 lg:grid-cols-[3fr_2fr]">
        {/* Hero — hidden di mobile */}
        <div className="hidden lg:block">
          <HeroSection />
        </div>

        {/* Form */}
        <main className="relative flex flex-col justify-center bg-background px-5 pt-6 pb-20 lg:px-10 lg:py-6">
          <div className="mx-auto w-full max-w-[550px]">
            <RegisterForm />
          </div>

          <footer className="mt-6 border-t border-border pt-3 text-center text-xs text-foreground/70">
            © {CURRENT_YEAR} Dapur Fiku. Hak cipta dilindungi.
          </footer>
        </main>
      </div>
    </div>
  );
}

export default Register;
