'use client';

import React, { useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { LaporanPolisiForm } from '@/components/laporan-polisi/laporan-polisi-form';

export default function NewLaporanPolisiPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const unit = searchParams.get('unit') as 'Pidum' | 'PPA' | 'Eksus' | 'Tipidter' | 'Tipidkor' | null;

    useEffect(() => {
        if (!unit) {
            toast({
                variant: 'destructive',
                title: 'Unit Belum Dipilih',
                description: 'Anda akan diarahkan untuk memilih unit.',
            });
            router.replace('/laporan-polisi/page'); // Redirect to a safe page, maybe main report page
        }
    }, [unit, router, toast]);

    if (!unit) {
        return (
            <div className="h-page flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
                <p className="ml-4">Mengarahkan kembali...</p>
            </div>
        );
    }
  
    return (
      <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">
            Tambah Laporan Perkara Baru untuk Unit {unit}
          </h2>
          <p className="text-muted-foreground">
            Isi formulir di bawah ini untuk membuat laporan perkara baru.
          </p>
        </div>
        <LaporanPolisiForm 
            unit={unit} 
            onSubmitSuccess={() => router.push('/laporan-polisi')}
            showBackButton={true}
        />
      </div>
    );
}
