
'use client';

import { useUser } from '@/hooks/use-user';
import { Skeleton } from '@/components/ui/skeleton';

export default function StafPage() {
  const { user, isUserLoading } = useUser();

  if (isUserLoading || !user) {
    return (
        <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
             <div>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-1/3 mt-2" />
             </div>
        </div>
    )
  }

  return (
    <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight font-headline">
          Halo, {user.pangkat} {user.name}
        </h2>
        <p className="text-muted-foreground">
          Anda login sebagai staf dari Unit {user.unit}.
        </p>
      </div>

       <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed shadow-sm">
        <div className="flex flex-col items-center gap-1 text-center">
          <h3 className="text-2xl font-bold tracking-tight">
            Area Kerja Staf
          </h3>
          <p className="text-sm text-muted-foreground">
            Fitur-fitur khusus untuk Anda akan ditampilkan di sini.
          </p>
        </div>
      </div>
    </div>
  );
}
