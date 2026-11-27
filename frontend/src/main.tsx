import { ThemeProvider } from '@/components/theme-provider';
import { SidebarProvider } from '@/components/ui/sidebar';
import { UserProfileProvider } from '@/providers/user-profile';
import { AppPreferencesProvider } from '@/providers/app-preferences';
import { IngredientsProvider } from '@/providers/IngredientsContext';
import { createRoot } from 'react-dom/client';
import App from './App';

import { StrictMode } from 'react';
import './index.css';

import { BrowserRouter } from 'react-router-dom';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="system">
      <AppPreferencesProvider>
        <IngredientsProvider>
          <UserProfileProvider>
            <SidebarProvider>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </SidebarProvider>
          </UserProfileProvider>
        </IngredientsProvider>
      </AppPreferencesProvider>
    </ThemeProvider>
  </StrictMode>
);
