'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Sidebar,
  SidebarProvider,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { AppLogo } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Landmark,
  ShieldHalf,
  GanttChartSquare,
  ChevronLeft,
} from 'lucide-react';
import { Header } from '@/components/header';
import { Separator } from '@/components/ui/separator';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/pertambangan', icon: Landmark, label: 'Pertambangan' },
  { href: '/perkebunan', icon: GanttChartSquare, label: 'Perkebunan' },
  { href: '/laporan-polisi', icon: ShieldHalf, label: 'Laporan Polisi' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2.5 p-2">
            <AppLogo className="h-7 w-7 text-primary" />
            <h2 className="text-xl font-bold font-headline text-foreground group-data-[collapsible=icon]:hidden">
              Mastermind
            </h2>
          </div>
        </SidebarHeader>
        <Separator />
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href} legacyBehavior passHref>
                  <SidebarMenuButton
                    isActive={pathname.startsWith(item.href)}
                    tooltip={{ children: item.label, side: 'right' }}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="group-data-[collapsible=icon]:hidden">
           <Separator />
           <div className="p-2">
            <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse</span>
            </Button>
           </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex flex-col overflow-y-auto">
        <Header />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
