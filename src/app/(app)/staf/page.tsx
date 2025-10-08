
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
             <div className="flex-1 grid grid-cols-4 gap-4">
                <Skeleton className="col-span-3 h-full" />
                <Skeleton className="col-span-1 h-full" />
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

       <div className="flex-1 grid grid-cols-4 gap-4">
        <div className="col-span-3 rounded-lg border border-dashed shadow-sm flex items-center justify-center">
            <div className="text-center p-8">
                <h3 className="text-xl font-bold tracking-tight">
                    Kolom Utama
                </h3>
                <p className="text-sm text-muted-foreground">
                    Area ini akan berisi formulir input data.
                </p>
            </div>
        </div>
        <div className="col-span-1 rounded-lg border border-dashed shadow-sm flex items-center justify-center">
             <div className="text-center p-8">
                <h3 className="text-xl font-bold tracking-tight">
                    Kolom Samping
                </h3>
                <p className="text-sm text-muted-foreground">
                    Area ini akan berisi daftar data.
                </p>
            </div>
        </div>
      </div>
    </div>
  );
}
