// import { useTheme } from '@/components/theme-provider';
import { type JSX } from 'react';

import { Route, Routes } from 'react-router-dom';
import Login from '@/pages/Login';
import Dashboard from './pages/Dashboard';

function App(): JSX.Element {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </>
  );
}

export default App;
