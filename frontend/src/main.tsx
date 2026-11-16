import { ThemeProvider } from '@/components/theme-provider';
import { createRoot } from 'react-dom/client';
import App from './App';

import { StrictMode } from 'react';
import './index.css';

import { BrowserRouter } from 'react-router-dom';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="system">
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>
);
