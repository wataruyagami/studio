import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/laporan-polisi/columns';
import { criminalCases } from '@/lib/data';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';

export default function LaporanPolisiPage() {
  // In a real app, you'd fetch this data
  const data = criminalCases;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
            <h2 className="text-2xl font-bold tracking-tight font-headline">Laporan Polisi</h2>
            <p className="text-muted-foreground">
            Kelola semua laporan polisi terkait pertambangan dan perkebunan.
            </p>
        </div>
      </div>
      {/* The DataTable is client-side, so we need to wrap the toolbar and table together */}
      <DataTable
        columns={columns}
        data={data}
        toolbar={
          // This is a placeholder for the toolbar component which needs to be a client component
          // to interact with the table. We pass table to it.
          // @ts-ignore - a little hack to pass table to a server component child
          (table) => (
            <DataTableToolbar
              table={table}
              filterColumnId="caseNumber"
              addHref="/laporan-polisi/new"
              addLabel="Tambah Laporan"
            />
          )
        }
      />
    </div>
  );
}
