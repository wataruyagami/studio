
import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/users/columns';
import { users } from '@/lib/data';

export default function UsersPage() {
  const data = users;

  return (
    <div className="space-y-4 h-full flex flex-col p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">Manajemen Pengguna</h2>
          <p className="text-muted-foreground">
            Tambah, edit, atau hapus data pengguna sistem.
          </p>
        </div>
      </div>
      <DataTable
        columns={columns}
        data={data}
        toolbarProps={{
          filterColumnId: "name",
          addHref: "/users/new",
          addLabel: "Tambah Pengguna",
          showExport: false,
        }}
      />
    </div>
  );
}
