import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/laporan-polisi/columns';
import { criminalCases } from '@/lib/data';

export default function LaporanPolisiPage() {
  const data = criminalCases;

  return (
    <div className="space-y-4 h-full flex flex-col p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
            <h2 className="text-2xl font-bold tracking-tight font-headline">Data Perkara</h2>
            <p className="text-muted-foreground">
            Kelola semua laporan polisi terkait pertambangan dan perkebunan.
            </p>
        </div>
      </div>
      <DataTable
        columns={columns}
        data={data}
        toolbarProps={{
          filterColumnId: "caseNumber",
          addHref: "/laporan-polisi/new",
          addLabel: "Tambah Laporan",
        }}
      />
    </div>
  );
}
