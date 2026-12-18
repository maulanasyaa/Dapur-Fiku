import * as React from 'react';
import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';

import ProfileAvatar from '@/components/sidebar/ProfileAvatar';
import { ProfileDialog } from '@/components/sidebar/ProfileDialog';
import { useUserProfile, type UserProfile } from '@/providers/user-profile';
import { useAuth } from '@/providers/AuthContext';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import LogoImage from '@/assets/images/logo-dapur-fiku.png';
import {
  Archive,
  LayoutGrid,
  LogOut,
  Mic,
  ScrollText,
  Settings,
  UtensilsCrossed,
  X,
} from 'lucide-react';


const data = {
  versions: ['1.0.1', '1.1.0-alpha', '2.0.0-beta1'],
  navMain: [
    {
      url: '#',
      items: [
        {
          title: 'Dashboard',
          url: '/dashboard',
          icon: LayoutGrid,
        },
        {
          title: 'Catat Transaksi',
          url: '/transactions',
          icon: Mic,
        },
        {
          title: 'Riwayat Transaksi',
          url: '/transaction-history',
          icon: ScrollText,
        },
        {
          title: 'HPP & Menu',
          url: '/hpp-menu',
          icon: UtensilsCrossed,
        },
        {
          title: 'Bahan Baku & Stok',
          url: '/ingredient-stock',
          icon: Archive,
        },
        {
          title: 'Pengaturan',
          url: '/settings',
          icon: Settings,
        },
      ],
    },
  ],
};

export function AppSidebarComponent({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const { state: sidebarState, isMobile, setOpenMobile } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const { profile, updateProfile } = useUserProfile();
  const { logout } = useAuth();

  async function handleSaveProfile(updated: UserProfile) {
    try {
      await updateProfile(updated);
      setProfileOpen(false);
      toast.success('Profil diperbarui');
    } catch {
      toast.error('Gagal menyimpan profil. Coba lagi.');
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutConfirmOpen(false);
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <Sidebar {...props}>
      <SidebarHeader className="flex flex-row items-center justify-between gap-2 mt-4">
        <div className="flex items-center gap-2 px-4 shrink-0">
          <img src={LogoImage} alt="" className="h-8 w-8 rounded-full" />
          <p className="font-heading text-3xl">Dapur Fiku</p>
        </div>
        {isMobile ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Tutup menu"
            className="size-11 shrink-0"
            onClick={() => setOpenMobile(false)}
          >
            <X className="size-5" aria-hidden="true" />
          </Button>
        ) : (
          <SidebarTrigger
            aria-label="Sembunyikan sidebar"
            className={`size-8 shrink-0 ${sidebarState === 'collapsed' ? 'hidden' : ''}`}
          />
        )}
      </SidebarHeader>
      <SidebarContent role="navigation" aria-label="Navigasi utama">
        {data.navMain.map((item) => (
          <SidebarGroup key={item.url}>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {item.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={location.pathname === item.url}
                      render={<NavLink to={item.url} />}
                      className="min-h-11 lg:min-h-8"
                      onClick={() => {
                        if (isMobile) setOpenMobile(false);
                      }}
                    >
                      {'icon' in item && (
                        <item.icon className="size-4 shrink-0" aria-hidden="true" />
                      )}
                      {item.title}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarRail
        aria-label="Lipat atau lebarkan sidebar"
        title="Lipat atau lebarkan sidebar"
      />
      <button
        type="button"
        onClick={() => setProfileOpen(true)}
        aria-label={`Edit profil ${profile.displayName || 'pengguna'}`}
        className="m-2 flex h-12 w-[calc(100%-1rem)] flex-row items-center justify-start gap-3 rounded-full bg-sidebar p-2 text-left shadow-md ring-1 ring-sidebar-border transition-all duration-300 ease-in-out motion-safe:hover:-translate-y-0.5 hover:bg-accent hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
      >
        <ProfileAvatar name={profile.displayName} avatar={profile.avatar} />
        <div className="min-w-0">
          <p className="truncate text-sm text-foreground">
            {profile.displayName}
          </p>
          <p className="truncate text-xs text-foreground/70">
            {profile.bio || profile.email}
          </p>
        </div>
      </button>

      <div className="m-2 mt-0">
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full justify-start text-foreground/70 transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
          onClick={() => setLogoutConfirmOpen(true)}
        >
          <LogOut className="size-4" aria-hidden="true" />
          Keluar
        </Button>
      </div>

      <AlertDialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Yakin ingin keluar?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda akan kembali ke halaman login. Sesi Anda akan diakhiri.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              className="min-h-11 sm:min-h-8"
              disabled={loggingOut}
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-h-11 sm:min-h-8"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? 'Keluar...' : 'Keluar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {profileOpen && (
        <ProfileDialog
          open={profileOpen}
          onOpenChange={setProfileOpen}
          profile={profile}
          onSave={handleSaveProfile}
        />
      )}
    </Sidebar>
  );
}

function AppSidebar({ children }: { children: React.ReactNode }) {
  const { state: sidebarState, isMobile, openMobile } = useSidebar();
  const isSidebarOpen = isMobile ? openMobile : sidebarState === 'expanded';

  return (
    <>
      <AppSidebarComponent />
      <SidebarInset>
        {!isSidebarOpen && (
          <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger
              aria-label={isMobile ? 'Buka menu' : 'Tampilkan sidebar'}
              className="ml-1 size-11 lg:size-8"
            />
          </header>
        )}
        {children}
      </SidebarInset>
    </>
  );
}

export default AppSidebar;
