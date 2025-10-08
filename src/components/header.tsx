
'use client';

import {
  LayoutDashboard,
  Landmark,
  ShieldHalf,
  GanttChartSquare,
  Bell,
  PlusCircle,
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
import React, { useEffect, useRef, useState } from 'react';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import type { CriminalCase } from '@/lib/types';
import { UnitSelectionDialog } from './laporan-polisi/unit-selection-dialog';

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
  const { toast } = useToast();

  const [hasNewNotification, setHasNewNotification] = useState(false);
  const isInitialLoad = useRef(true);
  const [isUnitDialogOpen, setIsUnitDialogOpen] = useState(false);

  const criminalCasesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'criminal_cases'),
      orderBy('createdAt', 'desc'),
      limit(1)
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
      // Check if the case is new and not created by the current user
      if (latestCase && latestCase.reportedBy?.uid !== user?.uid) {
        toast({
          title: "Laporan Perkara Baru",
          description: `Laporan No. ${latestCase.nomor_laporan} telah ditambahkan.`,
        });
        setHasNewNotification(true);
      }
    }
  }, [latestCases, user, toast]);

  const handleNotificationClick = () => {
    setHasNewNotification(false);
    // Potentially navigate to a notifications page or show a dropdown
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
              <Button variant="ghost" size="icon" onClick={handleNotificationClick} className="relative">
                <Bell />
                {hasNewNotification && (
                  <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-red-500" />
                )}
                <span className="sr-only">Notifications</span>
              </Button>
              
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
