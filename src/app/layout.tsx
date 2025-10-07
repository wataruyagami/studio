
'use client';

import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Inter } from 'next/font/google';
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

const PUBLIC_ROUTES = ['/login', '/register'];

function AppBody({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  const isPublicRoute = PUBLIC_ROUTES.some(path => pathname.startsWith(path));

  useEffect(() => {
    // This effect handles redirection based on auth state.
    if (isUserLoading) return; // Wait until loading is complete

    if (!user && !isPublicRoute) {
      // If the user is not logged in and is on a protected route, redirect to login.
      router.replace('/login');
    }

    if (user && isPublicRoute) {
      // If the user is logged in and tries to access a public route, redirect to dashboard.
      router.replace('/dashboard');
    }
  }, [user, isUserLoading, pathname, isPublicRoute, router]);

  // While loading, show a skeleton on protected routes
  if (isUserLoading && !isPublicRoute) {
    return (
      <div className="flex flex-col h-screen">
        <header className="sticky top-0 z-10 flex h-16 items-center border-b-2 bg-card px-4 md:px-6">
          <Skeleton className="h-10 w-1/4" />
          <div className="flex w-1/2 justify-center items-center space-x-2">
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
          <div className="flex w-1/4 justify-end">
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        </header>
        <main className="flex-1 overflow-hidden p-0.5">
          <div className="h-full w-full rounded-lg bg-card p-6">
            <Skeleton className="h-full w-full" />
          </div>
        </main>
        <footer className="flex items-center justify-center h-12 bg-card border-t-2 px-4 md:px-6">
          <Skeleton className="h-4 w-1/3" />
        </footer>
      </div>
    );
  }

  // On a protected route, if we're done loading but there's no user,
  // we render nothing to prevent a flash of content before the redirect effect runs.
  if (!isPublicRoute && !user) {
    return null;
  }

  // If it's a public route, or if the user is authenticated for a protected route
  if (isPublicRoute || user) {
    return (
      <div className="flex flex-col h-screen">
        {!isPublicRoute && <Header />}
        <main className={cn("flex-1 overflow-hidden", isPublicRoute ? 'h-screen' : '')}>
          {isPublicRoute ? children : <div className="h-full m-0.5">{children}</div>}
        </main>
        {!isPublicRoute && <Footer />}
      </div>
    );
  }

  // Fallback for any edge cases, though the useEffect should handle redirection.
  return null;
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <title>Mastermind Report</title>
        <meta name="description" content="Satreskrim Polres Kutai Kartanegara" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className={cn('font-body antialiased', inter.variable)}>
        <FirebaseClientProvider>
          <AppBody>{children}</AppBody>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
