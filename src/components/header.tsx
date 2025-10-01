'use client';

import {
  LayoutDashboard,
  Landmark,
  ShieldHalf,
  GanttChartSquare,
  Bell,
  PlusCircle,
  FilePlus,
  Users,
} from 'lucide-react';
import { AppLogo } from '@/components/icons';
import { UserNav } from '@/components/user-nav';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { useUser } from '@/hooks/use-user';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/pertambangan', icon: Landmark, label: 'Pertambangan' },
  { href: '/perkebunan', icon: GanttChartSquare, label: 'Perkebunan' },
  { href: '/laporan-polisi', icon: ShieldHalf, label: 'Laporan Polisi' },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useUser();

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm md:px-6">
      <Link href="/dashboard" className="flex items-center gap-2">
        <AppLogo className="h-6 w-6 text-primary" />
        <h1 className="hidden md:block text-lg font-semibold font-headline text-foreground">
          Mastermind Report
        </h1>
      </Link>

      <nav className="flex-1 justify-center hidden md:flex">
        <div className="flex items-center space-x-4 lg:space-x-6">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'text-sm font-medium transition-colors hover:text-primary',
                pathname.startsWith(item.href)
                  ? 'text-primary'
                  : 'text-muted-foreground'
              )}
            >
              {item.label}
            </Link>
          ))}
           {user.role === 'administrator' && (
             <Link
                href="/users"
                className={cn(
                  'text-sm font-medium transition-colors hover:text-primary',
                  pathname.startsWith('/users')
                    ? 'text-primary'
                    : 'text-muted-foreground'
                )}
              >
                Pengguna
              </Link>
           )}
        </div>
      </nav>

      <div className="flex flex-1 items-center justify-end gap-2">
        <Button variant="ghost" size="icon">
          <Bell />
          <span className="sr-only">Notifications</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <PlusCircle />
              <span className="sr-only">New Entry</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Buat Entri Baru</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push('/pertambangan/new')}>
              <Landmark className="mr-2" />
              <span>Objek Pertambangan</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push('/perkebunan/new')}>
              <GanttChartSquare className="mr-2" />
              <span>Objek Perkebunan</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => router.push('/laporan-polisi/new')}
            >
              <ShieldHalf className="mr-2" />
              <span>Laporan Perkara</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <UserNav />
      </div>
    </header>
  );
}