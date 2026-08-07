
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
  AlertTriangle,
  RefreshCcw,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-online-status';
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
import { collection, query, orderBy, limit, where, Timestamp } from 'firebase/firestore';
import type { CriminalCase, SectorObject } from '@/lib/types';
import { UnitSelectionDialog } from './laporan-polisi/unit-selection-dialog';
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';

interface Notification {
    id: string;
    title: string;
    subtitle: string;
    timestamp: any;
    type: 'attention' | 'status_change';
    targetUrl?: string;
}

const navItems = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/pertambangan', label: 'Pertambangan' },
  { href: '/perkebunan', label: 'Perkebunan' },
  { href: '/lainnya', label: 'Objek Lainnya' },
  { href: '/laporan-polisi', label: 'Data Perkara' },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const isOnline = useOnlineStatus();

  const [notificationCount, setNotificationCount] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [lastNotifCheck, setLastNotifCheck] = useState<Timestamp | null>(() => Timestamp.now());
  const [isUnitDialogOpen, setIsUnitDialogOpen] = useState(false);
  
  const isInitialLoad = useRef(true);

  // Seluruh user berhak menerima notifikasi atensi data pertambangan, perkebunan, dan lainnya
  const isEligibleForMasterDataAtensiNotif = Boolean(user);

  // --- Listener for ATTENTION CASES (Laporan Polisi) ---
  const attentionCasesQuery = useMemoFirebase(() => {
    if (!firestore || !lastNotifCheck || user?.role === 'Lapangan') return null;
    return query(
        collection(firestore, 'criminal_cases'),
        where('attentionGivenAt', '>', lastNotifCheck),
        orderBy('attentionGivenAt', 'desc'),
        limit(5)
    );
  }, [firestore, user?.role, lastNotifCheck]);

  const { data: attentionCases } = useCollection<CriminalCase>(attentionCasesQuery);

  // --- Listener for STATUS UPDATES (Laporan Polisi) ---
  const statusUpdateQuery = useMemoFirebase(() => {
      if (!firestore || !lastNotifCheck || user?.role === 'Lapangan') return null;
      return query(
          collection(firestore, 'criminal_cases'),
          where('statusUpdatedAt', '>', lastNotifCheck),
          orderBy('statusUpdatedAt', 'desc'),
          limit(5)
      );
  }, [firestore, user?.role, lastNotifCheck]);
  
  const { data: statusUpdateCases } = useCollection<CriminalCase>(statusUpdateQuery);

  // --- Listeners for MASTER DATA ATTENTION (Pertambangan, Perkebunan, Lainnya) ---
  const miningAttentionQuery = useMemoFirebase(() => {
    if (!firestore || !lastNotifCheck || !isEligibleForMasterDataAtensiNotif) return null;
    return query(
        collection(firestore, 'minings'),
        where('atensiUpdatedAt', '>', lastNotifCheck),
        orderBy('atensiUpdatedAt', 'desc'),
        limit(5)
    );
  }, [firestore, isEligibleForMasterDataAtensiNotif, lastNotifCheck]);

  const { data: miningAttentionCases } = useCollection<SectorObject>(miningAttentionQuery);

  const plantationAttentionQuery = useMemoFirebase(() => {
    if (!firestore || !lastNotifCheck || !isEligibleForMasterDataAtensiNotif) return null;
    return query(
        collection(firestore, 'plantations'),
        where('atensiUpdatedAt', '>', lastNotifCheck),
        orderBy('atensiUpdatedAt', 'desc'),
        limit(5)
    );
  }, [firestore, isEligibleForMasterDataAtensiNotif, lastNotifCheck]);

  const { data: plantationAttentionCases } = useCollection<SectorObject>(plantationAttentionQuery);

  const othersAttentionQuery = useMemoFirebase(() => {
    if (!firestore || !lastNotifCheck || !isEligibleForMasterDataAtensiNotif) return null;
    return query(
        collection(firestore, 'others'),
        where('atensiUpdatedAt', '>', lastNotifCheck),
        orderBy('atensiUpdatedAt', 'desc'),
        limit(5)
    );
  }, [firestore, isEligibleForMasterDataAtensiNotif, lastNotifCheck]);

  const { data: othersAttentionCases } = useCollection<SectorObject>(othersAttentionQuery);


  // Effect for Attention Notifications (Laporan Polisi)
  useEffect(() => {
    if (isInitialLoad.current) return;
    if (attentionCases && attentionCases.length > 0) {
       const newAttentionNotifications: Notification[] = attentionCases.map(c => ({
            id: `${c.id}-attention`,
            title: `Atensi Perkara: ${c.perkara}`,
            subtitle: `No: ${c.nomor_laporan}`,
            timestamp: c.attentionGivenAt,
            type: 'attention',
            targetUrl: '/laporan-polisi',
        }));
        
        setNotifications(prev => [...newAttentionNotifications, ...prev].slice(0, 10));
        setNotificationCount(prev => prev + newAttentionNotifications.length);
        if (attentionCases[0].attentionGivenAt) {
          setLastNotifCheck(attentionCases[0].attentionGivenAt);
        }
    }
  }, [attentionCases]);

  // Effect for Status Change Notifications (Laporan Polisi)
  useEffect(() => {
    if (isInitialLoad.current) return;
    if (statusUpdateCases && statusUpdateCases.length > 0) {
      const newStatusNotifications: Notification[] = statusUpdateCases.map(c => ({
        id: `${c.id}-status`,
        title: `Status Diubah: ${c.perkara}`,
        subtitle: `Menjadi: ${c.status_perkara}`,
        timestamp: c.statusUpdatedAt,
        type: 'status_change',
        targetUrl: '/laporan-polisi',
      }));

      setNotifications(prev => [...newStatusNotifications, ...prev].slice(0, 10));
      setNotificationCount(prev => prev + newStatusNotifications.length);
      if (statusUpdateCases[0].statusUpdatedAt) {
        setLastNotifCheck(statusUpdateCases[0].statusUpdatedAt);
      }
    }
  }, [statusUpdateCases]);

  // Effect for Mining Attention Notifications
  useEffect(() => {
    if (isInitialLoad.current) return;
    if (miningAttentionCases && miningAttentionCases.length > 0) {
      const activeItems = miningAttentionCases.filter(c => c.hasAtensi);
      if (activeItems.length > 0) {
        const newNotifs: Notification[] = activeItems.map(c => ({
          id: `${c.id}-mining-atensi`,
          title: `Atensi Pertambangan: ${c.name}`,
          subtitle: `Lokasi: ${c.location}${c.atensiComment ? ` - ${c.atensiComment}` : ''}`,
          timestamp: c.atensiUpdatedAt,
          type: 'attention',
          targetUrl: '/pertambangan',
        }));
        setNotifications(prev => [...newNotifs, ...prev].slice(0, 10));
        setNotificationCount(prev => prev + newNotifs.length);
        if (activeItems[0].atensiUpdatedAt) {
          setLastNotifCheck(activeItems[0].atensiUpdatedAt);
        }
      }
    }
  }, [miningAttentionCases]);

  // Effect for Plantation Attention Notifications
  useEffect(() => {
    if (isInitialLoad.current) return;
    if (plantationAttentionCases && plantationAttentionCases.length > 0) {
      const activeItems = plantationAttentionCases.filter(c => c.hasAtensi);
      if (activeItems.length > 0) {
        const newNotifs: Notification[] = activeItems.map(c => ({
          id: `${c.id}-plantation-atensi`,
          title: `Atensi Perkebunan: ${c.name}`,
          subtitle: `Lokasi: ${c.location}${c.atensiComment ? ` - ${c.atensiComment}` : ''}`,
          timestamp: c.atensiUpdatedAt,
          type: 'attention',
          targetUrl: '/perkebunan',
        }));
        setNotifications(prev => [...newNotifs, ...prev].slice(0, 10));
        setNotificationCount(prev => prev + newNotifs.length);
        if (activeItems[0].atensiUpdatedAt) {
          setLastNotifCheck(activeItems[0].atensiUpdatedAt);
        }
      }
    }
  }, [plantationAttentionCases]);

  // Effect for Others Attention Notifications
  useEffect(() => {
    if (isInitialLoad.current) return;
    if (othersAttentionCases && othersAttentionCases.length > 0) {
      const activeItems = othersAttentionCases.filter(c => c.hasAtensi);
      if (activeItems.length > 0) {
        const newNotifs: Notification[] = activeItems.map(c => ({
          id: `${c.id}-others-atensi`,
          title: `Atensi Objek Lainnya: ${c.name}`,
          subtitle: `Lokasi: ${c.location}${c.atensiComment ? ` - ${c.atensiComment}` : ''}`,
          timestamp: c.atensiUpdatedAt,
          type: 'attention',
          targetUrl: '/lainnya',
        }));
        setNotifications(prev => [...newNotifs, ...prev].slice(0, 10));
        setNotificationCount(prev => prev + newNotifs.length);
        if (activeItems[0].atensiUpdatedAt) {
          setLastNotifCheck(activeItems[0].atensiUpdatedAt);
        }
      }
    }
  }, [othersAttentionCases]);

  // Handle initial load
  useEffect(() => {
      const timer = setTimeout(() => {
          isInitialLoad.current = false;
      }, 1000);
      return () => clearTimeout(timer);
  }, []);

  const handleNotificationClick = () => {
    if (notificationCount > 0) {
      setNotificationCount(0);
    }
  };
  
  const handleMarkAllAsRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    setNotificationCount(0);
    setNotifications([]);
  };

  const isLapangan = user?.role === 'Lapangan';
  const isStaf = user?.role === 'Staf';
  const isTipidterStaf = isStaf && user?.unit === 'Tipidter';
  const showFullHeader = !isLapangan && (!isStaf || isTipidterStaf);

  const canViewMasterData = Boolean(user);
  
  const canCreateMasterData = user && (
    ['Admin', 'Pimpinan'].includes(user.role) || 
    (user.unit === 'Tipidter' && ['Kanit', 'Staf'].includes(user.role))
  );

  const filteredNavItems = navItems.filter(item => {
    // Jangan tampilkan 'Dashboard' utama untuk Staf Tipidter, biarkan fitur Staf yang utama.
    if (isTipidterStaf && ['/dashboard'].includes(item.href)) {
      return false;
    }
    
    // Cek akses Master Data untuk Tipidter Staf di nav items
    if (['/pertambangan', '/perkebunan', '/lainnya'].includes(item.href)) {
      return canViewMasterData;
    }
    return true;
  });

  return (
    <>
      <header className="sticky top-0 z-10 flex h-16 items-center border-b-2 bg-card px-4 md:px-6">
        <div className={cn("flex items-center", !showFullHeader ? "w-full" : "w-1/4")}>
          <Link href={isStaf ? '/staf' : '/dashboard'} className="flex items-center gap-2 transition-opacity hover:opacity-80">
            <AppLogo className="h-11 w-11" />
            <div className="hidden md:flex flex-col gap-0.5 mt-0.5">
              <h1 className="text-lg font-normal font-['Orbitron',_sans-serif] text-yellow-500 tracking-[0.15em] leading-tight drop-shadow-sm">
                <span className="font-bold">SENTINEL</span> SYSTEM
              </h1>
              <p className="text-[10px] sm:text-xs text-muted-foreground font-medium">
                Data Center Satreskrim Polres Kutai Kartanegara
              </p>
            </div>
          </Link>
        </div>

        {showFullHeader && (
          <nav className="flex w-1/2 justify-center items-center space-x-2">
              {filteredNavItems.map((item) => (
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
          {!isOnline && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 text-xs font-medium animate-pulse">
              <WifiOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Modus Offline (Cache Aktif)</span>
            </div>
          )}
          <DropdownMenu onOpenChange={(open) => open && handleNotificationClick()}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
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
                        <DropdownMenuItem key={notif.id} onSelect={() => router.push(notif.targetUrl || '/laporan-polisi')}>
                          <div className="flex items-start gap-3">
                             {notif.type === 'attention' ? (
                                <AlertTriangle className="h-4 w-4 text-destructive mt-1 flex-shrink-0" />
                             ) : (
                                <RefreshCcw className="h-4 w-4 text-muted-foreground mt-1 flex-shrink-0" />
                             )}
                             <div className="flex flex-col">
                               <p className="text-sm font-medium">{notif.title}</p>
                               <p className="text-xs text-muted-foreground">
                                {notif.subtitle}
                               </p>
                               <p className="text-xs text-muted-foreground">
                                {notif.timestamp?.toDate ? formatDistanceToNow(notif.timestamp.toDate(), { addSuffix: true, locale: id }) : 'Baru saja'}
                               </p>
                            </div>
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
                    {canCreateMasterData && (
                      <>
                        <DropdownMenuItem onClick={() => router.push('/pertambangan/new')}>
                          <Landmark className="mr-2" />
                          <span>Objek Pertambangan</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => router.push('/perkebunan/new')}>
                          <GanttChartSquare className="mr-2" />
                          <span>Objek Perkebunan</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => router.push('/lainnya/new')}>
                          <PlusCircle className="mr-2" />
                          <span>Objek Lainnya</span>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuItem onSelect={() => setIsUnitDialogOpen(true)}>
                      <ShieldHalf className="mr-2" />
                      <span>Laporan Perkara</span>
                    </DropdownMenuItem>
                    {user?.role === 'Admin' && (
                      <DropdownMenuItem onClick={() => router.push('/users')}>
                        <Users className="mr-2" />
                        <span>Manajemen Pengguna</span>
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
          <UserNav />
        </div>
      </header>
      <UnitSelectionDialog open={isUnitDialogOpen} onOpenChange={setIsUnitDialogOpen} />
    </>
  );
}
