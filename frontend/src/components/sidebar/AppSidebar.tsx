import * as React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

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

import LogoImage from '@/assets/images/logo-dapur-fiku.png';
import {
  Archive,
  LayoutGrid,
  Mic,
  ScrollText,
  Settings,
  UtensilsCrossed,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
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
          url: '#',
          icon: Archive,
        },
        {
          title: 'Pengaturan',
          url: '#',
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
      <Card className="flex flex-row items-center justify-start gap-5 p-2 rounded-full m-2 bg-sidebar shadow-md ring-0 h-12">
        <AvatarBadge />
        <div>
          <p className="text-sm text-foreground">Dapur Fiku</p>
          <p className="text-xs text-muted-foreground">Bu Ratna</p>
        </div>
      </Card>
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
