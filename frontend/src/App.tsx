// import { useTheme } from '@/components/theme-provider';
import Login from '@/pages/Login';
import { type JSX } from 'react';

import { Route, Routes } from 'react-router-dom';

function App(): JSX.Element {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
      </Routes>
    </>
  );
}

export default App;
