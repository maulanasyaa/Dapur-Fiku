import { cn } from '@/lib/utils';
import {
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  User,
} from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import LogoImage from '@/assets/images/logo-dapur-fiku.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { api } from '@/lib/api';

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, 'Nama minimal 3 karakter')
      .max(50, 'Nama maksimal 50 karakter'),
    email: z.string().trim().pipe(z.email('Email tidak valid')),
    password: z.string().min(6, 'Password minimal 6 karakter'),
    confirmPassword: z.string(),
    acceptTerms: z
      .boolean()
      .refine(
        (v) => v === true,
        'Anda harus menyetujui Syarat & Ketentuan'
      ),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Password tidak sama',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

const inputClass =
  'h-[54px] pl-11 pr-12 rounded-xl border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:ring-ring focus-visible:ring-2 focus-visible:border-transparent transition';

export function RegisterForm({ className, ...props }: ComponentProps<'div'>) {
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    formState: { errors, isSubmitting },
  } = form;

  const handleRegister = async (values: RegisterValues) => {
    setFormError(null);
    try {
      await api.post('/auth/register', {
        name: values.name,
        email: values.email,
        password: values.password,
      });
      toast.success('Akun berhasil dibuat. Silakan masuk.');
      navigate('/login', { replace: true });
    } catch (error) {
      setFormError(
        error instanceof Error && error.message
          ? error.message
          : 'Registrasi gagal. Coba lagi.'
      );
    }
  };

  return (
    <div className={cn('flex w-full flex-col', className)} {...props}>
      <div className="w-full max-w-[550px] rounded-3xl border border-border bg-card/95 p-6 shadow-lg sm:p-8">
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
            Buat akun baru
          </h1>
          <p className="mt-1 text-base text-muted-foreground">
            Mulai kelola dapur Anda hari ini
          </p>
        </div>

        <form
          className="mt-6 flex flex-col gap-3 font-sans"
          noValidate
          onSubmit={form.handleSubmit(handleRegister)}
        >
          {/* Nama */}
          <div className="space-y-1.5">
            <label
              htmlFor="name"
              className="block text-sm font-medium text-foreground"
            >
              Nama
            </label>
            <div className="relative">
              <User
                className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="name"
                placeholder="Nama Anda"
                autoComplete="name"
                enterKeyHint="next"
                required
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'name-error' : undefined}
                className={inputClass}
                {...form.register('name')}
              />
            </div>
            {errors.name && (
              <p id="name-error" className="text-sm text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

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
                enterKeyHint="next"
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
                autoComplete="new-password"
                enterKeyHint="next"
                required
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={
                  errors.password
                    ? 'password-hint password-error'
                    : 'password-hint'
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
            <p id="password-hint" className="text-xs text-muted-foreground">
              Minimal 6 karakter
            </p>
            {errors.password && (
              <p id="password-error" className="text-sm text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Ulangi Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium text-foreground"
            >
              Ulangi Password
            </label>
            <div className="relative">
              <LockKeyhole
                className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Ulangi password"
                autoComplete="new-password"
                enterKeyHint="done"
                required
                aria-invalid={errors.confirmPassword ? true : undefined}
                aria-describedby={
                  errors.confirmPassword
                    ? 'confirmPassword-error'
                    : undefined
                }
                className={cn(inputClass, 'pr-14')}
                {...form.register('confirmPassword')}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((s) => !s)}
                className="absolute right-1.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={
                  showConfirmPassword
                    ? 'Sembunyikan ulangi password'
                    : 'Tampilkan ulangi password'
                }
                aria-controls="confirmPassword"
              >
                {showConfirmPassword ? (
                  <EyeOff className="size-5" aria-hidden="true" />
                ) : (
                  <Eye className="size-5" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <p id="confirmPassword-error" className="text-sm text-destructive">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {/* Syarat */}
          <div className="space-y-1.5">
            <label
              htmlFor="acceptTerms"
              className="flex min-h-11 cursor-pointer items-start gap-2.5 py-1 text-sm"
            >
              <input
                id="acceptTerms"
                type="checkbox"
                className="mt-0.5 size-5 shrink-0 accent-primary dark:[color-scheme:dark]"
                aria-invalid={errors.acceptTerms ? true : undefined}
                aria-describedby={
                  errors.acceptTerms ? 'acceptTerms-error' : undefined
                }
                {...form.register('acceptTerms')}
              />
              <span className="text-muted-foreground">
                Saya menyetujui Syarat &amp; Ketentuan Dapur Fiku
              </span>
            </label>
            {errors.acceptTerms && (
              <p id="acceptTerms-error" className="text-sm text-destructive">
                {errors.acceptTerms.message}
              </p>
            )}
          </div>

          {/* Error dari server (409/422/429/5xx) */}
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
            className="h-[56px] w-full gap-2 rounded-xl text-base font-semibold"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Mendaftar...
              </>
            ) : (
              <>
                Daftar <ArrowRight className="size-4" aria-hidden="true" />
              </>
            )}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Sudah punya akun?{' '}
            <Link
              to="/login"
              className="font-medium text-primary underline underline-offset-2"
            >
              Masuk
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
