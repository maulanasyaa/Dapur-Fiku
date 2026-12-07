import { cn } from '@/lib/utils';
import { Eye, EyeOff, Loader2, LockKeyhole, Mail } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import LogoImage from '@/assets/images/logo-dapur-fiku.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/providers/AuthContext';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { api } from '@/lib/api';

const loginSchema = z.object({
  email: z.email('Email tidak valid'),
  password: z.string().min(6, 'Password harus minimal 6 karakter'),
});

type LoginValues = z.infer<typeof loginSchema>;

const inputClass =
  'h-[54px] pl-11 pr-12 rounded-[14px] border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:ring-ring focus-visible:ring-2 focus-visible:border-transparent transition';

export function LoginForm({ className, ...props }: ComponentProps<'div'>) {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const navigate = useNavigate();
  const { login } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (values: LoginValues) => {
    setSubmitting(true);
    try {
      await api.post('/auth/login', values);
      const { data } = await api.get<{ id: string; name: string; email: string; role: string }>('/auth/me');
      login(data);
      navigate('/dashboard');
    } catch (error) {
      console.log(error);
      toast.error('Email atau password salah');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={cn('flex flex-col', className)} {...props}>
      <div className="w-full max-w-[500px] rounded-[28px] border border-border bg-card/95 p-6 shadow-lg sm:p-8">
        {/* Logo */}
        <div className="flex justify-center">
          <img
            src={LogoImage}
            alt="Dapur Fiku"
            className="size-[72px] rounded-[22px] object-contain"
          />
        </div>

        {/* Heading */}
        <div className="mt-5 text-center">
          <h2 className="font-heading text-[38px] font-semibold leading-tight text-foreground">
            Masuk ke Dapur Fiku
          </h2>
          <p className="mt-1 text-[16px] text-muted-foreground">
            Lanjutkan kelola dapur Anda
          </p>
        </div>

        <form
          className="mt-7 flex flex-col gap-4 font-sans"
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
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-foreground"
              >
                Password
              </label>
              <a
                href="#"
                className="text-sm font-medium text-primary underline-offset-2 hover:underline"
              >
                Lupa Password?
              </a>
            </div>
            <div className="relative">
              <LockKeyhole className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Masukkan password"
                autoComplete="current-password"
                required
                className={cn(inputClass, 'pr-14')}
                {...form.register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={
                  showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                }
              >
                {showPassword ? (
                  <EyeOff className="size-5" />
                ) : (
                  <Eye className="size-5" />
                )}
              </button>
            </div>
            {form.formState.errors.password && (
              <p className="text-sm text-destructive">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          {/* Submit */}
          <Button
            type="submit"
            className="mt-1 h-[56px] w-full rounded-[14px] text-base font-semibold"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Masuk...
              </>
            ) : (
              'Masuk →'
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
