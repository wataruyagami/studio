import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/perkebunan/columns';
import { sectorObjects } from '@/lib/data';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';

export default function PerkebunanPage() {
  const data = sectorObjects.filter(obj => obj.type === 'Perkebunan');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
            <h2 className="text-2xl font-bold tracking-tight font-headline">Objek Perkebunan</h2>
            <p className="text-muted-foreground">
            Kelola semua data objek terkait sektor perkebunan.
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
              addHref="/perkebunan/new"
              addLabel="Tambah Objek"
            />
          )
        }
      />
    </div>
  );
}
