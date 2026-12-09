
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
  Menu,
  Boxes,
  Maximize,
  Minimize,
  FileSpreadsheet,
  Flame,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './ui/sheet';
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

import {
  isRouteAllowedForUser,
  getDefaultRouteForUser,
  canCreateMasterData as checkCanCreateMasterData,
  getNormalizedUserInfo,
} from '@/lib/role-permissions';

interface Notification {
    id: string;
    title: string;
    subtitle: string;
    timestamp: any;
    type: 'attention' | 'status_change';
    targetUrl?: string;
}

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/staf', label: 'Laman Staf', icon: FileSpreadsheet },
  { href: '/pertambangan', label: 'Pertambangan', icon: Landmark },
  { href: '/perkebunan', label: 'Perkebunan', icon: GanttChartSquare },
  { href: '/lainnya', label: 'Objek Lainnya', icon: Boxes },
  { href: '/laporan-polisi', label: 'Data Perkara', icon: ShieldHalf },
  { href: '/data-iup', label: 'Data IUP', icon: FileSpreadsheet },
  { href: '/data-hgu', label: 'Data HGU', icon: FileSpreadsheet },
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

  const { role: normalizedRole, unit: userUnit } = getNormalizedUserInfo(user);

  // Seluruh user berhak menerima notifikasi atensi data pertambangan, perkebunan, dan lainnya
  const isEligibleForMasterDataAtensiNotif = Boolean(user);

  // --- Listener for ATTENTION CASES (Laporan Polisi) ---
  const attentionCasesQuery = useMemoFirebase(() => {
    if (!firestore || !lastNotifCheck || normalizedRole === 'lapangan') return null;
    
    const isAdminOrPimpinan = normalizedRole === 'admin' || normalizedRole === 'pimpinan';
    
    if (isAdminOrPimpinan) {
        return query(
            collection(firestore, 'criminal_cases'),
            where('attentionGivenAt', '>', lastNotifCheck),
            orderBy('attentionGivenAt', 'desc'),
            limit(5)
        );
    } else {
        if (!userUnit) return null;
        return query(
            collection(firestore, 'criminal_cases'),
            where('unit', '==', userUnit),
            where('attentionGivenAt', '>', lastNotifCheck),
            orderBy('attentionGivenAt', 'desc'),
            limit(5)
        );
    }
  }, [firestore, normalizedRole, userUnit, lastNotifCheck]);

  const { data: attentionCases } = useCollection<CriminalCase>(attentionCasesQuery);

  // --- Listener for STATUS UPDATES (Laporan Polisi) ---
  const statusUpdateQuery = useMemoFirebase(() => {
      if (!firestore || !lastNotifCheck || normalizedRole === 'lapangan') return null;
      
      const isAdminOrPimpinan = normalizedRole === 'admin' || normalizedRole === 'pimpinan';
      
      if (isAdminOrPimpinan) {
          return query(
              collection(firestore, 'criminal_cases'),
              where('statusUpdatedAt', '>', lastNotifCheck),
              orderBy('statusUpdatedAt', 'desc'),
              limit(5)
          );
      } else {
          if (!userUnit) return null;
          return query(
              collection(firestore, 'criminal_cases'),
              where('unit', '==', userUnit),
              where('statusUpdatedAt', '>', lastNotifCheck),
              orderBy('statusUpdatedAt', 'desc'),
              limit(5)
          );
      }
  }, [firestore, normalizedRole, userUnit, lastNotifCheck]);
  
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

  // --- Listener for CRITICAL 100% CONFIDENCE HOTSPOTS IN KUKAR ---
  const critical100HotspotsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'validated_hotspots'),
      where('system_confidence_score', '>=', 100),
      orderBy('system_confidence_score', 'desc'),
      limit(5)
    );
  }, [firestore, user]);

  const { data: critical100Hotspots } = useCollection<any>(critical100HotspotsQuery);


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


  // Effect for Critical 100% Confidence Hotspot Notifications in Kukar
  useEffect(() => {
    if (isInitialLoad.current) return;
    if (critical100Hotspots && critical100Hotspots.length > 0) {
      const kukar100 = critical100Hotspots.filter(c => {
        const lat = c.latitude;
        const lng = c.longitude;
        const isCoordinateInKukar = lat >= -1.25 && lat <= 1.05 && lng >= 115.50 && lng <= 117.70;
        const isCoordinateInVicinity = lat >= -1.40 && lat <= 1.25 && lng >= 115.30 && lng <= 117.85;

        const kab = (c.kabupaten || '').toLowerCase();
        const prov = (c.provinsi || '').toLowerCase();
        const isOtherProvince =
          prov &&
          prov !== '-' &&
          !prov.includes('kalimantan timur') &&
          !prov.includes('kaltim');

        return (
          !isOtherProvince &&
          (kab.includes('kutai kartanegara') ||
            kab.includes('kukar') ||
            isCoordinateInKukar ||
            (isCoordinateInVicinity && !kab.includes('luar')))
        );
      });

      if (kukar100.length > 0) {
        const newNotifs: Notification[] = kukar100.map(c => ({
          id: `${c.id}-hotspot-100`,
          title: `🚨 DARURAT (100%): Titik Api di Kukar!`,
          subtitle: `Lokasi: ${c.desa && c.desa !== '-' ? `Desa ${c.desa}, ` : ''}${c.kecamatan && c.kecamatan !== '-' ? `Kec. ${c.kecamatan}` : c.location || 'Kukar'} - Sensor: ${c.source_detections?.length || 2} Satelit (NASA FIRMS)`,
          timestamp: c.createdAt || new Date().toISOString(),
          type: 'attention',
          targetUrl: `/dashboard?lat=${c.latitude}&lng=${c.longitude}`,
        }));

        setNotifications(prev => {
          const existingIds = new Set(prev.map(n => n.id));
          const filteredNew = newNotifs.filter(n => !existingIds.has(n.id));
          if (filteredNew.length === 0) return prev;
          setNotificationCount(cnt => cnt + filteredNew.length);
          return [...filteredNew, ...prev].slice(0, 15);
        });
      }
    }
  }, [critical100Hotspots]);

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

  const showFullHeader = Boolean(user);
  const canCreateMasterData = checkCanCreateMasterData(user);
  const filteredNavItems = navItems.filter(item => isRouteAllowedForUser(item.href, user));
  const canManageUsers = isRouteAllowedForUser('/users', user);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.warn("Fullscreen request failed:", err);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b-2 bg-card/95 backdrop-blur px-3 sm:px-4 md:px-6 gap-2">
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {showFullHeader && (
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden h-9 w-9">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 sm:w-80 p-0 flex flex-col">
                <SheetHeader className="p-4 border-b text-left">
                  <div className="flex items-center gap-2">
                    <AppLogo className="h-9 w-9" />
                    <div>
                      <SheetTitle className="text-base font-bold text-yellow-500 font-['Orbitron',_sans-serif] tracking-wider leading-tight">
                        SENTINEL SYSTEM
                      </SheetTitle>
                      <p className="text-[10px] text-muted-foreground">Satreskrim Polres Kutai Kartanegara</p>
                    </div>
                  </div>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase px-2 mb-2">Navigasi Utama</p>
                    {filteredNavItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = pathname.startsWith(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                            isActive
                              ? 'bg-accent text-accent-foreground font-semibold'
                              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                          )}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>

                  {canCreateMasterData && (
                    <div className="pt-2 border-t space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase px-2 mb-2">Entri Baru</p>
                      <Link
                        href="/pertambangan/new"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Landmark className="h-4 w-4 text-amber-500" />
                        <span>Objek Pertambangan</span>
                      </Link>
                      <Link
                        href="/perkebunan/new"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <GanttChartSquare className="h-4 w-4 text-emerald-500" />
                        <span>Objek Perkebunan</span>
                      </Link>
                      <Link
                        href="/lainnya/new"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Boxes className="h-4 w-4 text-blue-500" />
                        <span>Objek Lainnya</span>
                      </Link>
                      <button
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setIsUnitDialogOpen(true);
                        }}
                        className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground text-left"
                      >
                        <ShieldHalf className="h-4 w-4 text-rose-500" />
                        <span>Laporan Perkara</span>
                      </button>
                    </div>
                  )}

                  {canManageUsers && (
                    <div className="pt-2 border-t space-y-1">
                      <Link
                        href="/users"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Users className="h-4 w-4 text-purple-500" />
                        <span>Manajemen Pengguna</span>
                      </Link>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          )}

          <Link href={getDefaultRouteForUser(user)} className="flex items-center gap-2 transition-opacity hover:opacity-80 flex-shrink-0">
            <AppLogo className="h-9 w-9 sm:h-10 sm:w-10" />
            <div className="flex flex-col gap-0 mt-0.5">
              <h1 className="text-sm sm:text-base md:text-lg font-normal font-['Orbitron',_sans-serif] text-yellow-500 tracking-[0.12em] leading-tight drop-shadow-sm">
                <span className="font-bold">SENTINEL</span> <span className="hidden xs:inline">SYSTEM</span>
              </h1>
              <p className="hidden md:block text-[10px] sm:text-xs text-muted-foreground font-medium truncate max-w-[200px] lg:max-w-none">
                Data Center Satreskrim Polres Kutai Kartanegara
              </p>
            </div>
          </Link>
        </div>

        {showFullHeader && (
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2">
            {filteredNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs xl:text-sm font-medium transition-colors hover:bg-muted whitespace-nowrap',
                  pathname.startsWith(item.href)
                    ? 'bg-accent text-accent-foreground shadow-sm'
                    : 'text-muted-foreground'
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex items-center justify-end gap-1.5 sm:gap-2 flex-shrink-0">
          {!isOnline && (
            <div className="flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 text-[10px] sm:text-xs font-medium animate-pulse">
              <WifiOff className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Offline</span>
            </div>
          )}
          <DropdownMenu onOpenChange={(open) => open && handleNotificationClick()}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative h-9 w-9">
                <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
                {notificationCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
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
                    <DropdownMenuItem
                      key={notif.id}
                      onSelect={() => {
                        if (notif.targetUrl) {
                          if (notif.targetUrl.startsWith('/dashboard')) {
                            const urlParams = new URLSearchParams(notif.targetUrl.split('?')[1] || '');
                            const lat = parseFloat(urlParams.get('lat') || '');
                            const lng = parseFloat(urlParams.get('lng') || '');
                            const hotspotId = urlParams.get('hotspotId') || '';
                            if (!isNaN(lat) && !isNaN(lng)) {
                              window.dispatchEvent(
                                new CustomEvent('sentinel:focus-hotspot', {
                                  detail: { lat, lng, id: hotspotId },
                                })
                              );
                            }
                          }
                          router.push(notif.targetUrl);
                        } else {
                          router.push('/laporan-polisi');
                        }
                      }}
                    >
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
                <Button variant="ghost" size="icon" className="h-9 w-9">
                  <PlusCircle className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="sr-only">New Entry</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Buat Entri Baru</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {canCreateMasterData && (
                  <>
                    <DropdownMenuItem onClick={() => router.push('/pertambangan/new')}>
                      <Landmark className="mr-2 h-4 w-4" />
                      <span>Objek Pertambangan</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push('/perkebunan/new')}>
                      <GanttChartSquare className="mr-2 h-4 w-4" />
                      <span>Objek Perkebunan</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push('/lainnya/new')}>
                      <PlusCircle className="mr-2 h-4 w-4" />
                      <span>Objek Lainnya</span>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuItem onSelect={() => setIsUnitDialogOpen(true)}>
                  <ShieldHalf className="mr-2 h-4 w-4" />
                  <span>Laporan Perkara</span>
                </DropdownMenuItem>
                {canManageUsers && (
                  <DropdownMenuItem onClick={() => router.push('/users')}>
                    <Users className="mr-2 h-4 w-4" />
                    <span>Manajemen Pengguna</span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Keluar Layar Penuh (Smart TV)" : "Mode Layar Penuh (Smart TV)"}
          >
            {isFullscreen ? <Minimize className="h-4 w-4 sm:h-5 sm:w-5" /> : <Maximize className="h-4 w-4 sm:h-5 sm:w-5" />}
            <span className="sr-only">Mode TV Layar Penuh</span>
          </Button>
          <UserNav />
        </div>
      </header>
      <UnitSelectionDialog open={isUnitDialogOpen} onOpenChange={setIsUnitDialogOpen} />
    </>
  );
}
