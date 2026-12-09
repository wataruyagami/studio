'use client';

import { ColumnDef } from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';

export interface DataHGUItem {
  id: string;
  objectid?: string | number;
  provinsi?: string;
  kabupaten?: string;
  skema?: string;
  kode_tipol?: string | number;
  tipologi?: string;
  kategori?: string;
  keterangan?: string;
  luas?: string | number;
  dasar_hukum?: string;
  metadata?: string;
  koordinat?: string;
}

const renderCellLeft = (value: any) => {
  if (value == null || value === '' || value === '-') {
    return <span className="text-muted-foreground block text-left text-[11px] sm:text-[12px]">-</span>;
  }
  return (
    <div className="max-w-[22ch] min-w-[3ch] break-words [overflow-wrap:anywhere] whitespace-normal text-left text-[11px] sm:text-[12px] font-normal leading-tight">
      {String(value)}
    </div>
  );
};

const renderCellCenter = (value: any) => {
  if (value == null || value === '' || value === '-') {
    return <span className="text-muted-foreground block text-center text-[11px] sm:text-[12px]">-</span>;
  }
  return (
    <div className="max-w-[18ch] min-w-[3ch] break-words [overflow-wrap:anywhere] whitespace-normal text-center mx-auto text-[11px] sm:text-[12px] font-normal leading-tight">
      {String(value)}
    </div>
  );
};

const renderCellLimit24Left = (value: any) => {
  if (value == null || value === '' || value === '-') {
    return <span className="text-muted-foreground block text-left text-[11px] sm:text-[12px]">-</span>;
  }
  const str = String(value);
  const truncated = str.length > 28 ? `${str.slice(0, 28)}...` : str;
  return (
    <div className="max-w-[24ch] truncate text-left text-[11px] sm:text-[12px] font-normal leading-tight" title={str}>
      {truncated}
    </div>
  );
};

const getProvinceBadgeStyle = (provStr: string) => {
  const p = (provStr || '').toUpperCase().trim();
  if (p.includes('TIMUR') || p.includes('KALTIM')) {
    return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  }
  if (p.includes('SELATAN') || p.includes('KALSEL')) {
    return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
  }
  if (p.includes('TENGAH') || p.includes('KALTENG')) {
    return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30';
  }
  if (p.includes('BARAT') || p.includes('KALBAR')) {
    return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
  }
  if (p.includes('UTARA') || p.includes('KALTARA')) {
    return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
  }
  return 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30';
};

export const columns: ColumnDef<DataHGUItem>[] = [
  {
    accessorKey: 'objectid',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="ID" className="w-[65px] min-w-[65px]" />
    ),
    cell: ({ row }) => renderCellCenter(row.getValue('objectid')),
  },
  {
    accessorKey: 'provinsi',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Provinsi" />
    ),
    cell: ({ row }) => {
      const val = row.getValue('provinsi') as string;
      if (!val || val === '-') {
        return <span className="text-muted-foreground block text-left text-[11px] sm:text-[12px]">-</span>;
      }
      return (
        <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-bold border truncate max-w-[18ch] ${getProvinceBadgeStyle(val)}`}>
          {val}
        </span>
      );
    },
  },
  {
    accessorKey: 'kabupaten',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Kabupaten" className="w-[120px] min-w-[120px]" />
    ),
    cell: ({ row }) => renderCellLeft(row.getValue('kabupaten')),
  },
  {
    accessorKey: 'skema',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Skema" className="min-w-[140px]" />
    ),
    cell: ({ row }) => renderCellLeft(row.getValue('skema')),
  },
  {
    accessorKey: 'kategori',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Kategori" className="min-w-[180px]" />
    ),
    cell: ({ row }) => renderCellLimit24Left(row.getValue('kategori')),
  },
  {
    accessorKey: 'tipologi',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Tipologi" className="min-w-[160px]" />
    ),
    cell: ({ row }) => renderCellLimit24Left(row.getValue('tipologi')),
  },
  {
    accessorKey: 'keterangan',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Keterangan" className="min-w-[180px]" />
    ),
    cell: ({ row }) => renderCellLimit24Left(row.getValue('keterangan')),
  },
  {
    accessorKey: 'luas',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Luas (Ha)" className="w-[80px] min-w-[80px]" />
    ),
    cell: ({ row }) => renderCellCenter(row.getValue('luas')),
  },
  {
    accessorKey: 'dasar_hukum',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Dasar Hukum" className="min-w-[160px]" />
    ),
    cell: ({ row }) => renderCellLimit24Left(row.getValue('dasar_hukum')),
  },
  {
    accessorKey: 'koordinat',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Koordinat" className="min-w-[130px]" />
    ),
    cell: ({ row }) => renderCellCenter(row.getValue('koordinat')),
  },
];
