'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { criminalCases } from '@/lib/data';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

export function RecentCases() {
  const recentCases = criminalCases.slice(0, 5);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Laporan Terbaru</CardTitle>
        <CardDescription>
          Anda memiliki {criminalCases.length} total laporan polisi.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        {recentCases.map((caseItem, index) => (
          <div key={caseItem.id} className="flex items-center gap-4">
            <Avatar className="hidden h-9 w-9 sm:flex">
              <AvatarFallback>{index + 1}</AvatarFallback>
            </Avatar>
            <div className="grid gap-1">
              <p className="text-sm font-medium leading-none">
                {caseItem.caseNumber}
              </p>
              <p className="text-sm text-muted-foreground">
                Pelapor: {caseItem.reporter}
              </p>
            </div>
            <div className="ml-auto font-medium text-muted-foreground text-sm">{caseItem.unit}</div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
