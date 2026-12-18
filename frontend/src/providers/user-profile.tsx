import {
  createContext,
  useContext,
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

const EMPTY_PROFILE: UserProfile = {
  displayName: '',
  email: '',
  bio: '',
};

function profileFromUser(
  user: ReturnType<typeof useAuth>['user']
): UserProfile {
  if (!user) return EMPTY_PROFILE;
  return {
    displayName: user.name,
    email: user.email,
    bio: user.bio ?? '',
    avatar: user.avatar ?? undefined,
  };
}

function UserProfileState({
  user,
  refreshMe,
  children,
}: {
  user: ReturnType<typeof useAuth>['user'];
  refreshMe: ReturnType<typeof useAuth>['refreshMe'];
  children: ReactNode;
}) {
  // Optimistic override untuk perubahan yang sedang disimpan. Di-reset lewat
  // key provider saat user berganti (login/logout).
  const [optimistic, setOptimistic] = useState<UserProfile | null>(null);
  const profile = optimistic ?? profileFromUser(user);

  const updateProfile = async (updated: UserProfile) => {
    setOptimistic(updated);
    try {
      await api.patch('/auth/me', {
        name: updated.displayName.trim(),
        bio: updated.bio?.trim() || null,
        avatar: updated.avatar ?? null,
      });
      await refreshMe();
    } catch (error) {
      setOptimistic(null);
      throw error;
    }
  };

  return (
    <UserProfileContext.Provider value={{ profile, updateProfile }}>
      {children}
    </UserProfileContext.Provider>
  );
}

export function UserProfileProvider({ children }: { children: ReactNode }) {
  const { user, refreshMe } = useAuth();
  return (
    <UserProfileState
      key={user?.id ?? 'guest'}
      user={user}
      refreshMe={refreshMe}
    >
      {children}
    </UserProfileState>
  );
}

export function useUserProfile() {
  const ctx = useContext(UserProfileContext);
  if (!ctx)
    throw new Error('useUserProfile must be used within UserProfileProvider');
  return ctx;
}
