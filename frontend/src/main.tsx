import { Provider } from 'react-dom';
import { ThemeProvider } from '@/components/theme-provider';
import { createRoot } from 'react-dom/client';
import App from './App';
import { StrictMode } from 'react';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="system">
      <App />
    </ThemeProvider>
  </StrictMode>
);
