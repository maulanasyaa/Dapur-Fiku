import { cn } from '@/lib/utils';
import type { ComponentProps } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';

import { Input } from '@/components/ui/input';
import { Lock, Mail } from 'lucide-react';

// zod + react-hook-form
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

// api
import { api } from '@/lib/api';

const loginSchema = z.object({
  email: z.email('Email tidak valid'),
  password: z.string().min(6, 'Password harus minimal 6 karakter'),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm({ className, ...props }: ComponentProps<'div'>) {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const navigate = useNavigate();

  const handleLogin = async (values: LoginValues) => {
    try {
      await api.post('/auth/login', values);
      navigate('/dashboard');
    } catch (error) {
      console.log(error);
      toast.error('Email atau password salah');
    }
  };

  return (
    <div className={cn('flex flex-col gap-6 mt-5', className)} {...props}>
      <Card className="ring-0 hover:ring-1">
        <CardContent>
          <form
            className="flex flex-col gap-4 font-sans"
            onSubmit={form.handleSubmit(handleLogin)}
          >
            <FieldGroup className="flex flex-col gap-4">
              <Field>
                <FieldLabel htmlFor="email" className="text-sm font-medium">
                  Email
                </FieldLabel>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    required
                    className="h-11 pl-10 text-foreground placeholder:text-muted-foreground"
                    {...form.register('email')}
                  />
                </div>
                {form.formState.errors.email && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </Field>

              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel
                    htmlFor="password"
                    className="text-sm font-medium"
                  >
                    Password
                  </FieldLabel>
                  <a
                    href="#"
                    className="ml-auto text-sm underline-offset-4 hover:underline"
                  >
                    Lupa Password?
                  </a>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    required
                    placeholder="••••••••"
                    className="h-11 pl-10 text-foreground placeholder:text-muted-foreground"
                    {...form.register('password')}
                  />
                </div>
                {form.formState.errors.password && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </Field>

              <Field>
                <Button type="submit" className="w-full h-11">
                  Masuk
                </Button>
                <FieldDescription className="text-center text-sm text-muted-foreground">
                  Belum punya akun?{' '}
                  <a href="#" className="underline">
                    Daftar
                  </a>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
