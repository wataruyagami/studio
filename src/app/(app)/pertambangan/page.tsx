import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/pertambangan/columns';
import { sectorObjects } from '@/lib/data';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';

export default function PertambanganPage() {
  const data = sectorObjects.filter(obj => obj.type === 'Pertambangan');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
            <h2 className="text-2xl font-bold tracking-tight font-headline">Objek Pertambangan</h2>
            <p className="text-muted-foreground">
            Kelola semua data objek terkait sektor pertambangan.
            </p>
        </div>
      </div>
      <DataTable
        columns={columns}
        data={data}
        toolbar={
          // @ts-ignore
          (table) => (
            <DataTableToolbar
              table={table}
              filterColumnId="name"
              addHref="/pertambangan/new"
              addLabel="Tambah Objek"
            />
          )
        }
      />
    </div>
  );
}
