import { cn } from '@/lib/utils';
import { useState, type ComponentProps } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Loader2, Lock, Mail, User } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import LogoImage from '@/assets/images/logo-dapur-fiku.png';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { api } from '@/lib/api';

const registerSchema = z
  .object({
    name: z.string().min(3, 'Nama minimal 3 karakter'),
    email: z.email('Email tidak valid'),
    password: z.string().min(6, 'Password minimal 6 karakter'),
    confirmPassword: z.string(),
    acceptTerms: z
      .boolean()
      .refine((v) => v === true, 'Anda harus menyetujui syarat'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Password tidak sama',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

const inputClass =
  'h-10 pl-11 pr-12 rounded-[14px] border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:ring-ring focus-visible:ring-2 focus-visible:border-transparent transition';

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
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleRegister = async (values: RegisterValues) => {
    setSubmitting(true);
    try {
      await api.post('/auth/register', {
        name: values.name,
        email: values.email,
        password: values.password,
      });
      toast.success('Registrasi berhasil, silakan masuk');
      navigate('/login');
    } catch (error) {
      console.log(error);
      toast.error('Registrasi gagal, coba lagi');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={cn('flex w-full flex-col', className)} {...props}>
      <div className="mx-auto w-full max-w-[550px] rounded-[28px] border border-border bg-card/95 p-4 shadow-lg sm:p-5">
        {/* Logo */}
        <div className="flex justify-center">
          <img
            src={LogoImage}
            alt="Dapur Fiku"
            className="size-12 rounded-[22px] object-contain"
          />
        </div>

        {/* Heading */}
        <div className="mt-3 text-center">
          <h2 className="font-heading text-2xl font-semibold leading-tight text-foreground">
            Buat akun baru
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Mulai kelola dapur Anda hari ini
          </p>
        </div>

        <form
          className="mt-4 flex flex-col gap-2.5 font-sans"
          onSubmit={form.handleSubmit(handleRegister)}
        >
          {/* Nama */}
          <div className="space-y-1.5">
            <label htmlFor="name" className="block text-sm font-medium text-foreground">
              Nama
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="name"
                placeholder="Nama Anda"
                autoComplete="name"
                required
                className={inputClass}
                {...form.register('name')}
              />
            </div>
            {form.formState.errors.name && (
              <p className="text-sm text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium text-foreground">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                autoComplete="email"
                required
                className={inputClass}
                {...form.register('email')}
              />
            </div>
            {form.formState.errors.email && (
              <p className="text-sm text-destructive">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-sm font-medium text-foreground">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 6 karakter"
                autoComplete="new-password"
                required
                className={cn(inputClass, 'pr-14')}
                {...form.register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? 'Sembunyi' : 'Lihat'}
              </button>
            </div>
            {form.formState.errors.password && (
              <p className="text-sm text-destructive">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          {/* Ulangi Password */}
          <div className="space-y-1.5">
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-foreground">
              Ulangi Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                placeholder="Ulangi password"
                autoComplete="new-password"
                required
                className={cn(inputClass, 'pr-14')}
                {...form.register('confirmPassword')}
              />
            </div>
            {form.formState.errors.confirmPassword && (
              <p className="text-sm text-destructive">
                {form.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>

          {/* Syarat */}
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-primary"
              {...form.register('acceptTerms')}
            />
            <span className="text-muted-foreground">
              Saya menyetujui{' '}
              <a href="#" className="font-medium text-primary underline underline-offset-2">
                Syarat &amp; Ketentuan
              </a>
            </span>
          </label>
          {form.formState.errors.acceptTerms && (
            <p className="text-sm text-destructive">
              {form.formState.errors.acceptTerms.message}
            </p>
          )}

          {/* Submit */}
          <Button
            type="submit"
            className="h-10 w-full rounded-[13px] text-base font-semibold"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Mendaftar...
              </>
            ) : (
              'Daftar →'
            )}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-medium text-primary underline underline-offset-2">
              Masuk
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
