import { ThemeProvider } from '@/components/theme-provider';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AppPreferencesProvider } from '@/providers/app-preferences';

import { IngredientsProvider } from '@/providers/IngredientsContext';
import { AuthProvider } from '@/providers/AuthContext';
import { UserProfileProvider } from '@/providers/user-profile';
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
        <UserProfileProvider>
          <AuthProvider>
            <SidebarProvider>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </SidebarProvider>
          </UserProfileProvider>
        </IngredientsProvider>
          </AuthProvider>
        </UserProfileProvider>
      </AppPreferencesProvider>
    </ThemeProvider>
  </StrictMode>
);
