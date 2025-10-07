
'use client';

import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Inter } from 'next/font/google';
import { cn } from '@/lib/utils';
import { FirebaseClientProvider } from '@/firebase';
import { usePathname } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Skeleton } from '@/components/ui/skeleton';
import React from 'react';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const PUBLIC_ROUTES = ['/login', '/register'];

function AppBody({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isUserLoading } = useUser();

  const isPublicRoute = PUBLIC_ROUTES.some(path => pathname.startsWith(path));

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

  if (isPublicRoute) {
    return <>{children}</>;
  }
  
  // This handles the case where the user is definitely logged out on a protected route,
  // before middleware kicks in. Renders nothing, preventing a flash.
  if (!user && !isUserLoading) {
      return null;
  }

  return (
    <div className="flex flex-col h-screen">
      <Header />
      <main className="flex-1 overflow-hidden">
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
