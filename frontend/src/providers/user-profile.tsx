import { createContext, useContext, useState, type ReactNode } from 'react';

export interface UserProfile {
  displayName: string;
  email: string;
  bio?: string;
  avatar?: string;
}

interface UserProfileContextType {
  profile: UserProfile;
  updateProfile: (updated: UserProfile) => void;
}

const UserProfileContext = createContext<UserProfileContextType | undefined>(
  undefined
);

const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Bu Ratna',
  email: 'bu.ratna@example.com',
  bio: '',
};

export function UserProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);

  const updateProfile = (updated: UserProfile) => setProfile(updated);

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
