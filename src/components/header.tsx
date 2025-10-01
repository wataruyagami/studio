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
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/pertambangan', label: 'Pertambangan' },
  { href: '/perkebunan', label: 'Perkebunan' },
  { href: '/laporan-polisi', label: 'Laporan Polisi' },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useUser();

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center border-b bg-background/80 px-4 backdrop-blur-sm md:px-6">
      <div className="flex w-1/3 items-center">
        <Link href="/dashboard" className="flex items-center gap-2">
          <AppLogo className="h-6 w-6 text-primary" />
          <h1 className="hidden md:block text-lg font-semibold font-headline text-foreground">
            Mastermind Report
          </h1>
        </Link>
      </div>

      <nav className="flex w-1/3 justify-center">
        <div className="hidden items-center space-x-2 rounded-full border bg-card p-1 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-colors hover:bg-muted',
                pathname.startsWith(item.href)
                  ? 'bg-accent text-accent-foreground'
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
                  'rounded-full px-4 py-1.5 text-sm font-medium transition-colors hover:bg-muted',
                  pathname.startsWith('/users')
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground'
                )}
              >
                Pengguna
              </Link>
           )}
        </div>
      </nav>

      <div className="flex w-1/3 items-center justify-end gap-2">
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
