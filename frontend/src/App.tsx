// import { useTheme } from '@/components/theme-provider';
import { type JSX } from 'react';

import { FloatingThemeToggle } from '@/components/FloatingThemeToggle';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { Toaster } from '@/components/ui/sonner';
import { TanyaFab } from '@/components/tanya/TanyaFab';
import { useAuth } from '@/providers/AuthContext';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import HppMenu from './pages/HppMenu';
import Settings from './pages/Settings';

import IngredientStock from './pages/IngredientStock';
import TransactionHistory from './pages/TransactionHistory';
import Transactions from './pages/Transactions';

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
        <Route
          path="/ingredient-stock"
          element={
            <ProtectedRoute>
              <IngredientStock />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/transactions"
          element={
            <ProtectedRoute>
              <Transactions />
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
          path="/hpp-menu"
          element={
            <ProtectedRoute>
              <HppMenu />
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
      <FloatingThemeToggle />
      <Toaster position="top-center" />
    </>
  );
}

export default App;
