
'use client';

import * as React from 'react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { FirebaseClientProvider, useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  React.useEffect(() => {
    // Jika loading selesai dan tidak ada user, redirect ke halaman login
    if (!isUserLoading && !user) {
      router.replace('/login');
    }
  }, [user, isUserLoading, router]);

  // Selama loading, tampilkan skeleton atau loading state
  if (isUserLoading || !user) {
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

  // Jika user sudah login, tampilkan layout aplikasi
  return (
      <div className="flex flex-col h-screen">
        <Header />
        <main className="flex-1 overflow-hidden">
          <div className="h-full m-0.5">
            {children}
          </div>
        </main>
        <Footer />
      </div>
  );
}


export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseClientProvider>
      <ProtectedLayout>
        {children}
      </ProtectedLayout>
    </FirebaseClientProvider>
  );
}
