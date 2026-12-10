
'use client';

import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import localFont from 'next/font/local';
import { cn } from '@/lib/utils';
import { FirebaseClientProvider } from '@/firebase';
import { usePathname, useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Skeleton } from '@/components/ui/skeleton';
import React, { useEffect } from 'react';

const inter = localFont({
  src: './fonts/inter-latin.woff2',
  variable: '--font-inter',
  weight: '100 900',
});

const montserrat = localFont({
  src: './fonts/montserrat-latin.woff2',
  variable: '--font-montserrat',
  weight: '600 800',
});

const orbitron = localFont({
  src: './fonts/orbitron-latin.woff2',
  variable: '--font-orbitron',
  weight: '400 900',
});

import { isRouteAllowedForUser, getDefaultRouteForUser } from '@/lib/role-permissions';

const PUBLIC_ROUTES = ['/login', '/register'];

function AppBody({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  const isPublicRoute = PUBLIC_ROUTES.some(path => pathname.startsWith(path));

  useEffect(() => {
    if (isUserLoading) return;

    if (!user && !isPublicRoute) {
      router.replace('/login');
      return;
    }
    
    if (user) {
      if (isPublicRoute) {
        router.replace(getDefaultRouteForUser(user));
      } else if (!isRouteAllowedForUser(pathname, user)) {
        router.replace(getDefaultRouteForUser(user));
      }
    }
  }, [user, isUserLoading, isPublicRoute, router, pathname]);

  if ((isUserLoading && !isPublicRoute) || (!user && !isPublicRoute)) {
    return (
      <div className="flex flex-col min-h-screen lg:h-screen">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b-2 bg-card px-4 md:px-6">
          <Skeleton className="h-9 w-36 sm:w-48" />
          <div className="hidden lg:flex items-center space-x-2">
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
          <div className="flex items-center space-x-2">
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto lg:overflow-hidden p-2 sm:p-4">
          <div className="h-full w-full rounded-lg bg-card p-4 sm:p-6">
            <Skeleton className="h-full min-h-[300px] w-full" />
          </div>
        </main>
        <footer className="flex items-center justify-center h-12 bg-card border-t-2 px-4 md:px-6">
          <Skeleton className="h-4 w-1/3" />
        </footer>
      </div>
    );
  }

  if (isPublicRoute) {
    return <div className="min-h-screen">{children}</div>;
  }
  
  if (!user) {
      return null;
  }

  return (
    <div className="flex flex-col min-h-screen lg:h-screen">
      <Header />
      <main className="flex-1 overflow-y-auto lg:overflow-hidden pb-2 mb-1">
        <div className="h-full m-0.5">{children}</div>
      </main>
      <Footer />
    </div>
  );
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const isDev =
      process.env.NODE_ENV !== 'production' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    if (isDev) {
      // Unregister stale service workers & purge caches in dev so Turbopack chunks never collide
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((reg) => reg.unregister().catch(() => {}));
      }).catch(() => {});
      if ('caches' in window) {
        caches.keys().then((keys) => {
          keys.forEach((key) => caches.delete(key).catch(() => {}));
        }).catch(() => {});
      }
      return;
    }

    const onLoad = () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service worker registration failed:', err);
      });
    };
    if (document.readyState === 'complete') {
      onLoad();
    } else {
      window.addEventListener('load', onLoad, { once: true });
      return () => window.removeEventListener('load', onLoad);
    }
  }, []);

  return (
    <html lang="en" className="dark">
      <head>
        <title>SENTINEL</title>
        <meta name="description" content="Data Center Satreskrim Polres Kutai Kartanegara" />
      </head>
      <body className={cn('font-body antialiased', inter.variable, montserrat.variable, orbitron.variable)}>
        <FirebaseClientProvider>
          <AppBody>{children}</AppBody>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
