
'use client';

import {
  LayoutDashboard,
  Landmark,
  ShieldHalf,
  GanttChartSquare,
  Bell,
  PlusCircle,
  Users,
  CheckCheck,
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
import React, { useEffect, useRef, useState } from 'react';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import type { CriminalCase } from '@/lib/types';
import { UnitSelectionDialog } from './laporan-polisi/unit-selection-dialog';
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';

const navItems = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/pertambangan', label: 'Pertambangan' },
  { href: '/perkebunan', label: 'Perkebunan' },
  { href: '/laporan-polisi', label: 'Data Perkara' },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const { firestore } = useFirebase();

  const [notificationCount, setNotificationCount] = useState(0);
  const [notifications, setNotifications] = useState<CriminalCase[]>([]);
  const isInitialLoad = useRef(true);
  const [isUnitDialogOpen, setIsUnitDialogOpen] = useState(false);

  const criminalCasesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'criminal_cases'),
      orderBy('createdAt', 'desc'),
      limit(5) // Get latest 5 for the dropdown
    );
  }, [firestore]);

  const { data: latestCases } = useCollection<CriminalCase>(criminalCasesQuery);

  useEffect(() => {
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }

    if (latestCases && latestCases.length > 0) {
      const latestCase = latestCases[0];
      // Only trigger for new cases not created by the current user
      if (latestCase && latestCase.reportedBy?.uid !== user?.uid && !notifications.some(n => n.id === latestCase.id)) {
        setNotifications(prev => [latestCase, ...prev].slice(0, 5));
        setNotificationCount(prev => prev + 1);
      }
    }
  }, [latestCases, user, notifications]);

  const handleNotificationClick = () => {
    // When the user opens the dropdown, reset the count
    setNotificationCount(0);
  };
  
  const handleMarkAllAsRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    setNotificationCount(0);
    setNotifications([]);
  };

  const isLapangan = user?.role === 'Lapangan';
  const isStaf = user?.role === 'Staf';
  const showFullHeader = !isLapangan && !isStaf;

  return (
    <>
      <header className="sticky top-0 z-10 flex h-16 items-center border-b-2 bg-card px-4 md:px-6">
        <div className={cn("flex items-center", !showFullHeader ? "w-full" : "w-1/4")}>
          <div className="flex items-center gap-2">
            <AppLogo className="h-10 w-10" />
            <h1 className="hidden md:block text-lg font-semibold font-headline text-foreground">
              Mastermind Report
            </h1>
          </div>
        </div>

        {showFullHeader && (
          <nav className="flex w-1/2 justify-center items-center space-x-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'rounded-full px-4 py-1.5 text-sm font-medium transition-colors hover:bg-muted whitespace-nowrap',
                    pathname.startsWith(item.href)
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground'
                  )}
                >
                  {item.label}
                </Link>
              ))}
          </nav>
        )}

        <div className={cn("flex items-center justify-end gap-2", !showFullHeader ? "w-auto" : "w-1/4")}>
          {!isLapangan && (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" onClick={handleNotificationClick} className="relative">
                    <Bell />
                    {notificationCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                        {notificationCount}
                      </span>
                    )}
                    <span className="sr-only">Notifications</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  <DropdownMenuLabel>Notifikasi Terbaru</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {notifications.length > 0 ? (
                    <>
                      {notifications.map(notif => (
                        <DropdownMenuItem key={notif.id} onSelect={() => router.push('/laporan-polisi')}>
                          <div className="flex flex-col">
                             <p className="text-sm font-medium">{notif.perkara}</p>
                             <p className="text-xs text-muted-foreground">
                              LP: {notif.nomor_laporan}
                             </p>
                             <p className="text-xs text-muted-foreground">
                              {notif.createdAt?.toDate ? formatDistanceToNow(notif.createdAt.toDate(), { addSuffix: true, locale: id }) : 'Baru saja'}
                             </p>
                          </div>
                        </DropdownMenuItem>
                      ))}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={handleMarkAllAsRead} className="flex items-center justify-center text-xs text-muted-foreground cursor-pointer">
                        <CheckCheck className="mr-2 h-3 w-3" />
                        Tandai semua dibaca
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                        Tidak ada notifikasi baru.
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              
              {showFullHeader && (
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
                    <DropdownMenuItem onSelect={() => setIsUnitDialogOpen(true)}>
                      <ShieldHalf className="mr-2" />
                      <span>Laporan Perkara</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push('/users/new')}>
                      <Users className="mr-2" />
                      <span>Manajemen Pengguna</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </>
          )}
          <UserNav />
        </div>
      </header>
      <UnitSelectionDialog open={isUnitDialogOpen} onOpenChange={setIsUnitDialogOpen} />
    </>
  );
}
