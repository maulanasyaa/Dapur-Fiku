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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import LogoImage from '@/assets/images/logo-dapur-fiku.png';
import {
  Archive,
  LayoutGrid,
  LogOut,
  Mic,
  ScrollText,
  Settings,
  User,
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
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              aria-label="Menu akun"
              className="m-2 flex h-12 w-[calc(100%-1rem)] flex-row items-center justify-start gap-5 rounded-full bg-sidebar p-2 text-left shadow-md ring-0 transition-all duration-300 ease-in-out hover:-translate-y-0.5 hover:bg-accent hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-accent"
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
          }
        />
        <DropdownMenuContent
          align="start"
          side="top"
          className="w-64"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground leading-none">
                  {profile.displayName}
                </p>
                <p className="text-xs text-muted-foreground leading-none">
                  {profile.email}
                </p>
              </div>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => setProfileOpen(true)}>
              <User aria-hidden="true" />
              Profil
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate('/settings')}>
              <Settings aria-hidden="true" />
              Pengaturan
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={handleLogout}
            disabled={loggingOut}
          >
            <LogOut aria-hidden="true" />
            {loggingOut ? 'Keluar...' : 'Logout'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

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
