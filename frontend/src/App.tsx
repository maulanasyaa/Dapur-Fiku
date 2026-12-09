// import { useTheme } from '@/components/theme-provider';
import { type JSX } from 'react';

import { FloatingThemeToggle } from '@/components/FloatingThemeToggle';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { Toaster } from '@/components/ui/sonner';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import { Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import HppMenu from './pages/HppMenu';
import Settings from './pages/Settings';

import IngredientStock from './pages/IngredientStock';
import TransactionHistory from './pages/TransactionHistory';
import Transactions from './pages/Transactions';
import Tanya from './pages/Tanya';

function App(): JSX.Element {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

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
          path="/tanya"
          element={
            <ProtectedRoute>
              <Tanya />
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
      <FloatingThemeToggle />
      <Toaster position="top-center" />
    </>
  );
}

export default App;
