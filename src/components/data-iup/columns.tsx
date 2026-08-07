'use client';

import { ColumnDef } from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';

export interface DataIUPItem {
  id: string;
  pejabat?: string;
  provinsi?: string;
  kabupaten?: string;
  jenis_izin?: string;
  badan_usaha?: string;
  nama_usaha?: string;
  sk_iup?: string;
  tanggal_berlaku?: string;
  tanggal_berakhir?: string;
  kegiatan?: string;
  luas?: string | number;
  komoditas?: string;
  lokasi?: string;
  alamat?: string;
  koordinat?: string;
}

/**
 * Helper for Left-Aligned cell rendering (18-char max wrap, 3pt smaller font)
 */
const renderCellLeft = (value: any) => {
  if (value == null || value === '' || value === '-') {
    return <span className="text-muted-foreground block text-left text-[11px] sm:text-[12px]">-</span>;
  }
  return (
    <div className="max-w-[18ch] min-w-[3ch] break-words [overflow-wrap:anywhere] whitespace-normal text-left text-[11px] sm:text-[12px] font-normal leading-tight">
      {String(value)}
    </div>
  );
};

/**
 * Helper for Center-Aligned cell rendering (18-char max wrap, font size increased by 3pt)
 */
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

/**
 * Helper for Left-Aligned truncated cell rendering (18-char max limit, font size increased by 3pt)
 */
const renderCellLimit18Left = (value: any) => {
  if (value == null || value === '' || value === '-') {
    return <span className="text-muted-foreground block text-left text-[11px] sm:text-[12px]">-</span>;
  }
  const str = String(value);
  const truncated = str.length > 18 ? str.slice(0, 18) : str;
  return (
    <div className="max-w-[18ch] truncate text-left text-[11px] sm:text-[12px] font-normal leading-tight" title={str}>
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

export const columns: ColumnDef<DataIUPItem>[] = [
  {
    accessorKey: 'pejabat',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Pejabat" className="w-[70px] min-w-[70px]" />
    ),
    cell: ({ row }) => renderCellLeft(row.getValue('pejabat')),
  },
  {
    accessorKey: 'provinsi',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Provinsi" />
    ),
    cell: ({ row }) => {
      const val = row.getValue('provinsi') as string;
      if (!val || val === '-') return <span className="text-muted-foreground block text-left text-[11px] sm:text-[12px]">-</span>;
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
      <DataTableColumnHeader column={column} title="Kabupaten" className="w-[85px] min-w-[85px]" />
    ),
    cell: ({ row }) => renderCellLeft(row.getValue('kabupaten')),
  },
  {
    accessorKey: 'jenis_izin',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Izin" className="w-[40px] min-w-[40px]" />
    ),
    cell: ({ row }) => renderCellCenter(row.getValue('jenis_izin')),
  },
  {
    accessorKey: 'badan_usaha',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Bentuk Usaha" className="w-[85px] min-w-[85px]" />
    ),
    cell: ({ row }) => renderCellCenter(row.getValue('badan_usaha')),
  },
  {
    accessorKey: 'nama_usaha',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Nama Usaha" className="min-w-[170px]" />
    ),
    cell: ({ row }) => renderCellLeft(row.getValue('nama_usaha')),
  },
  {
    accessorKey: 'sk_iup',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="SK IUP" />
    ),
    cell: ({ row }) => renderCellLeft(row.getValue('sk_iup')),
  },
  {
    accessorKey: 'lokasi',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Lokasi" className="min-w-[130px]" />
    ),
    cell: ({ row }) => renderCellLimit18Left(row.getValue('lokasi')),
  },
  {
    accessorKey: 'tanggal_berlaku',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Tgl Brlku" className="w-[85px] min-w-[85px]" />
    ),
    cell: ({ row }) => renderCellCenter(row.getValue('tanggal_berlaku')),
  },
  {
    accessorKey: 'tanggal_berakhir',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Tgl Brkhr" className="w-[85px] min-w-[85px]" />
    ),
    cell: ({ row }) => renderCellCenter(row.getValue('tanggal_berakhir')),
  },
  {
    accessorKey: 'kegiatan',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Kegiatan" />
    ),
    cell: ({ row }) => renderCellLeft(row.getValue('kegiatan')),
  },
  {
    accessorKey: 'luas',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Luas" className="w-[65px] min-w-[65px]" />
    ),
    cell: ({ row }) => renderCellCenter(row.getValue('luas')),
  },
  {
    accessorKey: 'komoditas',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Komoditas" className="w-[85px] min-w-[85px]" />
    ),
    cell: ({ row }) => renderCellLeft(row.getValue('komoditas')),
  },
];
