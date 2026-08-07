
'use client';

import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Inter, Montserrat, Orbitron } from 'next/font/google';
import { cn } from '@/lib/utils';
import { FirebaseClientProvider } from '@/firebase';
import { usePathname, useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Skeleton } from '@/components/ui/skeleton';
import React, { useEffect } from 'react';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  weight: ['600', '700', '800'],
});

const orbitron = Orbitron({
  subsets: ['latin'],
  variable: '--font-orbitron',
  weight: ['400', '700', '900'],
});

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
            if (user.role === 'Staf') {
                router.replace('/staf');
            } else {
                router.replace('/dashboard');
            }
        } else if (user.role === 'Staf' && !pathname.startsWith('/staf') && !pathname.startsWith('/profile')) {
            const isTipidterStaf = user.unit === 'Tipidter';
            const isMasterDataRoute = pathname.startsWith('/pertambangan') || pathname.startsWith('/perkebunan') || pathname.startsWith('/lainnya') || pathname.startsWith('/data-iup');
            const isMasterDataNewRoute = isMasterDataRoute && pathname.endsWith('/new');
            const isLaporanPolisiRoute = pathname.startsWith('/laporan-polisi');
            
            if (!(isTipidterStaf && (isMasterDataNewRoute || isLaporanPolisiRoute))) {
                router.replace('/staf');
            }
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
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch((err) => {
          console.warn('Service worker registration failed:', err);
        });
      });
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
