// import { useTheme } from '@/components/theme-provider';
import { type JSX } from 'react';

import { FloatingThemeToggle } from '@/components/FloatingThemeToggle';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { IngredientSessionProvider } from '@/providers/IngredientSessionProvider';
import { Toaster } from '@/components/ui/sonner';
import { TanyaFab } from '@/components/tanya/TanyaFab';
import { useAuth } from '@/providers/AuthContext';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import HppMenu from './pages/HppMenu';
import Settings from './pages/Settings';

import IngredientStock from './pages/IngredientStock';
import TransactionHistory from './pages/TransactionHistory';
import Transactions from './pages/Transactions';

// Halaman yang membutuhkan data bahan baku (provider di-mount hanya di sini
// agar dashboard & halaman lain tidak ikut memanggil /ingredients).
function IngredientRoutes(): JSX.Element {
  return (
    <ProtectedRoute>
      <IngredientSessionProvider>
        <Outlet />
      </IngredientSessionProvider>
    </ProtectedRoute>
  );
}

function App(): JSX.Element {
  const { user } = useAuth();
  const location = useLocation();
  // Lindungi data: FAB Tanya AI tidak muncul di halaman publik (login/register).
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />

        {/* protected routes */}
        <Route element={<IngredientRoutes />}>
          <Route path="/ingredient-stock" element={<IngredientStock />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/hpp-menu" element={<HppMenu />} />
        </Route>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/transaction-history"
          element={
            <ProtectedRoute>
              <TransactionHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
      </Routes>
      {user && !isAuthPage && <TanyaFab />}
      {/* Di halaman Pengaturan sudah ada kontrol tema sendiri. */}
      {location.pathname !== '/settings' && <FloatingThemeToggle />}
      <Toaster position="top-center" />
    </>
  );
}

export default App;
