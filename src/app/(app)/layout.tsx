'use client';

import * as React from 'react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col h-screen max-h-screen overflow-hidden">
      <Header />
      <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      <Footer />
    </div>
  );
}
