
'use client';

import { ColumnDef } from '@tanstack/react-table';
import { CriminalCase } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, AlertTriangle, ShieldCheck, Trash2 } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

type ColumnsProps = {
  onUpdateStatus: (caseId: string, newStatus: CriminalCase['status_perkara']) => void;
  onGiveAttention: (caseId: string, caseNumber: string) => void;
  onDelete: (caseId: string) => void;
};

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

const ALL_STATUSES: CriminalCase['status_perkara'][] = ['Lidik', 'Sidik', 'Henti Lidik', 'Henti Sidik', 'HAP 1', 'HAP 2', 'P21', 'Lainnya'];

import { canGiveAttention as checkCanGiveAttention, canDeleteDocument } from '@/lib/role-permissions';

const RowActions = ({ row, onUpdateStatus, onGiveAttention, onDelete }: { row: any; onUpdateStatus: ColumnsProps['onUpdateStatus']; onGiveAttention: ColumnsProps['onGiveAttention'], onDelete: ColumnsProps['onDelete'] }) => {
  const caseItem = row.original as CriminalCase;
  const { user } = useUser();
  const canGiveAttn = checkCanGiveAttention(user);
  const canDelete = canDeleteDocument(user);
  const hasAttention = !!caseItem.attentionGivenAt;

  return (
    <AlertDialog>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canGiveAttn && (
            <DropdownMenuItem onClick={() => onGiveAttention(caseItem.id, caseItem.nomor_laporan)}>
                {hasAttention ? <ShieldCheck className="mr-2 h-4 w-4 text-green-500" /> : <AlertTriangle className="mr-2 h-4 w-4 text-destructive" />}
                {hasAttention ? "Cabut Atensi" : "Beri Atensi"}
            </DropdownMenuItem>
        )}
        
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <span>Edit Status</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent>
              {ALL_STATUSES.map(status => (
                <DropdownMenuItem 
                  key={status} 
                  onClick={() => onUpdateStatus(caseItem.id, status)}
                  disabled={caseItem.status_perkara === status}
                >
                  {status}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>

          <DropdownMenuSeparator />
          <AlertDialogTrigger asChild>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              disabled={!canDelete}
              onSelect={(e) => e.preventDefault()}
            >
              <Trash2 className="mr-2 h-4 w-4"/> Delete
            </DropdownMenuItem>
          </AlertDialogTrigger>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialogContent>
          <AlertDialogHeader>
              <AlertDialogTitle>Anda Yakin?</AlertDialogTitle>
              <AlertDialogDescription>
                  Tindakan ini tidak dapat dibatalkan. Ini akan menghapus data perkara secara permanen.
              </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction onClick={() => onDelete(caseItem.id)}>Lanjutkan</AlertDialogAction>
          </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export const columns = ({ onUpdateStatus, onGiveAttention, onDelete }: ColumnsProps): ColumnDef<CriminalCase>[] => [
  {
    accessorKey: 'nomor_laporan',
    header: 'Nomor LP',
    cell: ({ row }) => {
      const hasAttention = !!row.original.attentionGivenAt;
      return (
        <div className="flex items-center gap-2">
            {hasAttention && <AlertTriangle className="h-4 w-4 text-destructive" />}
            <span className="truncate w-32">{row.getValue('nomor_laporan')}</span>
        </div>
      )
    }
  },
  {
    accessorKey: 'perkara',
    header: 'Perkara',
    cell: ({ row }) => <div className="truncate w-48">{row.getValue('perkara')}</div>
  },
   {
    accessorKey: 'tanggal_laporan',
    header: 'Tanggal',
    cell: ({ row }) => {
      const value = row.getValue('tanggal_laporan') as any;
      if (!value) return null;
      // Check if it's a Firestore Timestamp and convert it
      const date = value.toDate ? value.toDate() : new Date(value);
      try {
        // Check if date is valid before formatting
        if (isNaN(date.getTime())) {
            return "Invalid Date";
        }
        return format(date, 'dd/MM/yy');
      } catch (e) {
        return "Invalid Date";
      }
    },
  },
  {
    accessorKey: 'status_perkara',
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.getValue('status_perkara')} />,
  },
  {
    accessorKey: 'unit',
    header: 'Unit',
  },
  {
    id: 'actions',
    cell: ({ row }) => <RowActions row={row} onUpdateStatus={onUpdateStatus} onGiveAttention={onGiveAttention} onDelete={onDelete} />,
  },
];
