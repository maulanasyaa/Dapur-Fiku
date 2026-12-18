import { cn } from '@/lib/utils';
import {
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
} from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import LogoImage from '@/assets/images/logo-dapur-fiku.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/providers/AuthContext';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { api } from '@/lib/api';

const loginSchema = z.object({
  email: z.string().trim().pipe(z.email('Email tidak valid')),
  password: z.string().min(1, 'Password wajib diisi'),
});

type LoginValues = z.infer<typeof loginSchema>;

const inputClass =
  'h-[54px] pl-11 pr-12 rounded-xl border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:ring-ring focus-visible:ring-2 focus-visible:border-transparent transition';

export function LoginForm({ className, ...props }: ComponentProps<'div'>) {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const navigate = useNavigate();
  const { user, isLoading, login } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    formState: { errors, isSubmitting },
  } = form;

  const handleLogin = async (values: LoginValues) => {
    setFormError(null);
    try {
      await api.post('/auth/login', values);
      const { data } = await api.get<{
        id: string;
        name: string;
        email: string;
        role: string;
      }>('/auth/me');
      login(data);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setFormError(
        error instanceof Error && error.message
          ? error.message
          : 'Gagal masuk. Coba lagi.'
      );
    }
  };

  // Sudah login → jangan tampilkan form lagi.
  if (!isLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className={cn('flex flex-col', className)} {...props}>
      <div className="w-full max-w-[500px] rounded-3xl border border-border bg-card/95 p-6 shadow-lg sm:p-8">
        {/* Logo */}
        <div className="flex justify-center">
          <img
            src={LogoImage}
            alt="Dapur Fiku"
            width={254}
            height={256}
            decoding="async"
            className="size-[72px] rounded-2xl object-contain"
          />
        </div>

        {/* Heading */}
        <div className="mt-5 text-center">
          <h1 className="text-balance font-heading text-[30px] font-semibold leading-tight text-foreground sm:text-[38px]">
            Masuk ke Dapur Fiku
          </h1>
          <p className="mt-1 text-[16px] text-muted-foreground">
            Lanjutkan kelola dapur Anda
          </p>
        </div>

        <form
          className="mt-7 flex flex-col gap-4 font-sans"
          noValidate
          onSubmit={form.handleSubmit(handleLogin)}
        >
          {/* Email */}
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-sm font-medium text-foreground"
            >
              Email
            </label>
            <div className="relative">
              <Mail
                className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="email"
                type="email"
                inputMode="email"
                placeholder="name@example.com"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? 'email-error' : undefined}
                className={inputClass}
                {...form.register('email')}
              />
            </div>
            {errors.email && (
              <p id="email-error" className="text-sm text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-foreground"
            >
              Password
            </label>
            <div className="relative">
              <LockKeyhole
                className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Masukkan password"
                autoComplete="current-password"
                enterKeyHint="go"
                required
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={
                  errors.password ? 'password-error' : undefined
                }
                className={cn(inputClass, 'pr-14')}
                {...form.register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-1.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={
                  showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                }
                aria-controls="password"
              >
                {showPassword ? (
                  <EyeOff className="size-5" aria-hidden="true" />
                ) : (
                  <Eye className="size-5" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password && (
              <p id="password-error" className="text-sm text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Error dari server (401/429/5xx) */}
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          )}

          {/* Submit */}
          <Button
            type="submit"
            className="mt-1 h-[56px] w-full gap-2 rounded-xl text-base font-semibold"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Masuk...
              </>
            ) : (
              <>
                Masuk <ArrowRight className="size-4" aria-hidden="true" />
              </>
            )}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Belum punya akun?{' '}
            <Link
              to="/register"
              className="font-medium text-primary underline underline-offset-2"
            >
              Daftar
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
