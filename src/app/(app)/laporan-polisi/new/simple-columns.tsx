
'use client';

import { ColumnDef } from '@tanstack/react-table';
import { CriminalCase } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const StatusBadge = ({ status }: { status: CriminalCase['status_perkara'] }) => {
  const variant: 'default' | 'secondary' | 'destructive' | 'outline' =
    status === 'P21'
      ? 'default'
      : ['Lidik', 'Sidik'].includes(status)
      ? 'outline'
      : ['Henti Lidik', 'Henti Sidik'].includes(status)
      ? 'destructive'
      : 'secondary';
  
  const statusColor = status === 'P21' ? 'bg-green-500 hover:bg-green-600' :
                      status === 'Sidik' ? 'border-amber-500 text-amber-500' :
                      '';

  return <Badge variant={variant} className={cn("whitespace-nowrap", statusColor)}>{status}</Badge>;
};


export const columns: ColumnDef<CriminalCase>[] = [
  {
    accessorKey: 'nomor_laporan',
    header: 'Nomor LP',
    cell: ({ row }) => <div className="truncate w-24">{row.getValue('nomor_laporan')}</div>
  },
  {
    accessorKey: 'perkara',
    header: 'Perkara',
     cell: ({ row }) => <div className="truncate w-28">{row.getValue('perkara')}</div>
  },
  {
    accessorKey: 'status_perkara',
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.getValue('status_perkara')} />,
  },
];
