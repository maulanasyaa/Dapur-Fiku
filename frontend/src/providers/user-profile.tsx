import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from '@/providers/AuthContext';
import { api } from '@/lib/api';

export interface UserProfile {
  displayName: string;
  email: string;
  bio?: string;
  avatar?: string;
}

interface UserProfileContextType {
  profile: UserProfile;
  updateProfile: (updated: UserProfile) => Promise<void>;
}

const UserProfileContext = createContext<UserProfileContextType | undefined>(
  undefined
);

export function UserProfileProvider({ children }: { children: ReactNode }) {
  const { user, refreshMe } = useAuth();

  // Profil awal: kosong, menunggu user login.
  const [profile, setProfile] = useState<UserProfile>({
    displayName: '',
    email: '',
    bio: '',
  });

  // Sinkronkan profil dengan user yang login (dari /auth/me).
  // Saat user berubah (login/logout), set ulang dari data asli.
  useEffect(() => {
    if (user) {
      setProfile((current) => ({
        displayName: user.name,
        email: user.email,
        bio: current.bio ?? '',
        avatar: current.avatar,
      }));
    } else {
      setProfile({ displayName: '', email: '', bio: '' });
    }
  }, [user?.id, user?.name, user?.email]);

  // Simpan perubahan profil ke server, lalu sinkronkan user di AuthContext.
  // Optimistic UI: tampilkan dulu, kembali ke nilai lama jika API gagal.
  const updateProfile = async (updated: UserProfile) => {
    const previous = profile;
    setProfile(updated);
    try {
      await api.patch('/auth/me', {
        name: updated.displayName,
        bio: updated.bio ?? null,
        avatar: updated.avatar ?? null,
      });
      await refreshMe();
    } catch (error) {
      setProfile(previous);
      throw error;
    }
  };

  return (
    <UserProfileContext.Provider value={{ profile, updateProfile }}>
      {children}
    </UserProfileContext.Provider>
  );
}

export function useUserProfile() {
  const ctx = useContext(UserProfileContext);
  if (!ctx)
    throw new Error('useUserProfile must be used within UserProfileProvider');
  return ctx;
}
