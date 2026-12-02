import { useAuth } from '@/providers/AuthContext';
import { type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();

  // 1. Masih mengecek sesi → tampilkan loading (jangan redirect dulu)
  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-sm text-muted-foreground">Memuat...</p>
      </div>
    );
  }

  // 2. Belum login → arahkan ke /login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 3. Sudah login → tampilkan halaman yang diminta
  return <>{children}</>;
}
