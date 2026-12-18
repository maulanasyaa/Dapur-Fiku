import type { ReactNode } from 'react';

import { IngredientsProvider } from '@/providers/IngredientsContext';
import { useAuth } from '@/providers/AuthContext';

// Reset seluruh state bahan baku saat user berganti (login/logout),
// sehingga data pengguna sebelumnya tidak tersisa di memori.
export function IngredientSessionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();
  return (
    <IngredientsProvider key={user?.id ?? 'guest'}>
      {children}
    </IngredientsProvider>
  );
}
