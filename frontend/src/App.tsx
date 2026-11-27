// import { useTheme } from '@/components/theme-provider';
import { type JSX } from 'react';

import { FloatingThemeToggle } from '@/components/FloatingThemeToggle';
import { Toaster } from '@/components/ui/sonner';
import Login from '@/pages/Login';
import { Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import TransactionHistory from './pages/TransactionHistory';
import Transactions from './pages/Transactions';
import HppMenu from './pages/HppMenu';
import Settings from './pages/Settings';
import BahanbakuStok from './pages/BahanbakuStok';

function App(): JSX.Element {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/transaction-history" element={<TransactionHistory />} />
        <Route path="/hpp-menu" element={<HppMenu />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/bahanbaku-stok" element={<BahanbakuStok />} />
      </Routes>
      <FloatingThemeToggle />
      <Toaster position="top-center" />
    </>
  );
}

export default App;
