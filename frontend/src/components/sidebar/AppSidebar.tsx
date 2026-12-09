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

import AvatarBadge from '@/components/sidebar/AvatarBadge';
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
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';

import { Separator } from '../ui/separator';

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
          title: 'Tanya AI',
          url: '/tanya',
          icon: Sparkles,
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
  const sidebarState = useSidebar().state;
  const location = useLocation();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const { profile, updateProfile } = useUserProfile();
  const { logout } = useAuth();

  function handleSaveProfile(updated: UserProfile) {
    updateProfile(updated);
    setProfileOpen(false);
    toast.success('Profil diperbarui');
  }

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
    navigate('/login');
  }

  return (
    <Sidebar {...props}>
      <SidebarHeader className="flex flex-row items-center justify-between gap-2 mt-4">
        <div className="flex items-center gap-2 px-4 shrink-0">
          <img src={LogoImage} alt="Logo" className="h-8 w-8 rounded-full" />
          <h2 className="font-heading text-3xl">Dapur Fiku</h2>
        </div>
        <SidebarTrigger
          className={`${sidebarState === 'collapsed' ? 'hidden' : ''}`}
        />
      </SidebarHeader>
      <SidebarContent>
        {data.navMain.map((item) => (
          <SidebarGroup key={item.url}>
            <SidebarGroupContent>
              <SidebarMenu>
                {item.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={location.pathname === item.url}
                      render={<NavLink to={item.url} />}
                    >
                      {'icon' in item && (
                        <item.icon className="size-4 shrink-0" />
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
      <SidebarRail />
      <button
        type="button"
        onClick={() => setProfileOpen(true)}
        aria-label="Edit profil"
        className="m-2 flex h-12 w-[calc(100%-1rem)] flex-row items-center justify-start gap-5 rounded-full bg-sidebar p-2 text-left shadow-md ring-0 transition-all duration-300 ease-in-out hover:-translate-y-0.5 hover:bg-accent hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <AvatarBadge name={profile.displayName} avatar={profile.avatar} />
        <div className="min-w-0">
          <p className="truncate text-sm text-foreground">
            {profile.displayName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {profile.bio || profile.email}
          </p>
        </div>
      </button>

      <div className="m-2 mt-0">
        <Button
          type="button"
          variant="outline"
          className="w-full justify-start text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
          onClick={() => setLogoutConfirmOpen(true)}
        >
          <LogOut className="size-4" aria-hidden />
          Logout
        </Button>
      </div>

      <AlertDialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Yakin ingin logout?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda akan kembali ke halaman login. Sesi Anda akan diakhiri.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loggingOut}>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? 'Keluar...' : 'Logout'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        profile={profile}
        onSave={handleSaveProfile}
      />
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
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className={`ml-1 ${isSidebarOpen ? 'hidden' : ''}`} />
          <Separator
            orientation="vertical"
            className="mr-2 data-[orientation=vertical]:h-4"
          />
        </header>
        {children}
      </SidebarInset>
    </>
  );
}

export default AppSidebar;
