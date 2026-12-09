import { api, onUnauthorized } from '@/lib/api';
import { toast } from 'sonner';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

// 1. Tipe data user (dari GET /auth/me)
interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  bio?: string | null;
  avatar?: string | null;
}

// 2. Bentuk nilai yang disediakan context (yang dikonsumsi komponen lain)
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (user: User) => void; // dipanggil setelah login sukses
  logout: () => Promise<void>; // hapus sesi (cookie + state)
  refreshMe: () => Promise<void>; // ambil ulang user dari /auth/me
}

// 3. Buat context object, default undefined (biar bisa deteksi "di luar provider")
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 4. Provider — membungkus app & menyimpan state global
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 5. Restore sesi: cek sekali saat app dimuat
  useEffect(() => {
    const loadSession = async () => {
      try {
        const { data } = await api.get<User>('/auth/me');
        setUser(data);
      } catch {
        setUser(null); // cookie tidak valid / kadaluwarsa
      }
    };

    loadSession().finally(() => setIsLoading(false));
  }, []);

  // 6. Tangani token kedaluwarsa secara terpusat: logout + redirect.
  // Didaftarkan sekali saat mount. Guard mencegah 401 paralel memicu
  // logout berulang; jika sudah di /login, hanya kosongkan state.
  const handlingUnauthorized = useRef(false);
  useEffect(() => {
    onUnauthorized(async () => {
      if (handlingUnauthorized.current) return;
      handlingUnauthorized.current = true;
      try {
        await logout();
      } finally {
        handlingUnauthorized.current = false;
        if (window.location.pathname !== '/login') {
          toast.error('Sesi kedaluwarsa. Silakan login kembali.');
          window.location.href = '/login';
        }
      }
    });

    return () => {
      onUnauthorized(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 6. login & logout
  const login = (loggedInUser: User) => setUser(loggedInUser);

  // Ambil ulang profil user dari server (mis. setelah update profil).
  const refreshMe = async () => {
    try {
      const { data } = await api.get<User>('/auth/me');
      setUser(data);
    } catch {
      // biarkan state lama; belum tentu sesi bermasalah
    }
  };

  // Logout: hapus cookie di BE, lalu kosongkan state.
  // Tetap kosongkan state walau API gagal, agar user tidak terkunci.
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // abaikan — state tetap dibersihkan
    } finally {
      setUser(null);
    }
  };

  // 7. Render Provider dengan nilai context
  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

// 8. Hook untuk mengonsumsi context
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider');
  }
  return ctx;
}
