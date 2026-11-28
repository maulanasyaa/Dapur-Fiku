import { cn } from '@/lib/utils';
import { useState, type ComponentProps } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Loader2, Lock, Mail, User } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChefHatIcon } from '@/components/register/BrandLogo';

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
  'h-[52px] pl-11 pr-12 rounded-[14px] border-[#E8D8C4] bg-white text-foreground placeholder:text-[#B8A48E] focus-visible:ring-ring focus-visible:ring-2 focus-visible:border-transparent transition';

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
    <div className={cn('flex flex-col', className)} {...props}>
      <div className="w-full max-w-[550px] rounded-[28px] border border-[#EFE4D4] bg-white/95 p-8 shadow-[0_12px_40px_-12px_rgba(121,80,47,0.18)] sm:p-[44px]">
        {/* Logo */}
        <div className="flex justify-center">
          <span className="flex size-[72px] items-center justify-center rounded-[22px] bg-[#F8DCA8] text-[#79502F]">
            <ChefHatIcon className="size-10" />
          </span>
        </div>

        {/* Heading */}
        <div className="mt-5 text-center">
          <h2 className="font-heading text-[36px] font-semibold leading-tight text-[#5C3A21]">
            Buat akun baru
          </h2>
          <p className="mt-1 text-[16px] text-[#8A6B52]">
            Mulai kelola dapur Anda hari ini
          </p>
        </div>

        <form
          className="mt-7 flex flex-col gap-4 font-sans"
          onSubmit={form.handleSubmit(handleRegister)}
        >
          {/* Nama */}
          <div className="space-y-1.5">
            <label htmlFor="name" className="block text-sm font-medium text-[#5C3A21]">
              Nama
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#B8A48E]" />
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
            <label htmlFor="email" className="block text-sm font-medium text-[#5C3A21]">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#B8A48E]" />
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
            <label htmlFor="password" className="block text-sm font-medium text-[#5C3A21]">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#B8A48E]" />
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
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#8A6B52] hover:text-[#5C3A21]"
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
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-[#5C3A21]">
              Ulangi Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#B8A48E]" />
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
              className="mt-0.5 size-4 accent-[#79502F]"
              {...form.register('acceptTerms')}
            />
            <span className="text-[#8A6B52]">
              Saya menyetujui{' '}
              <a href="#" className="font-medium text-[#79502F] underline underline-offset-2">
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
            className="h-[50px] w-full rounded-[13px] text-base font-semibold"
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

          <p className="text-center text-sm text-[#8A6B52]">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-medium text-[#79502F] underline underline-offset-2">
              Masuk
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
