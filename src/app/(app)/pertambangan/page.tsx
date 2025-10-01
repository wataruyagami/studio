import { MapPlaceholder } from "@/components/dashboard/map-placeholder";
import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/pertambangan/columns';
import { sectorObjects } from '@/lib/data';
import { BiaxialBarChart } from "@/components/pertambangan/biaxial-bar-chart";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";

export default function PertambanganPage() {
  const data = sectorObjects.filter(obj => obj.type === 'Pertambangan');

  return (
    <div className="grid grid-cols-1 md:grid-cols-10 gap-4 h-full">
      <div className="md:col-span-4 h-full flex flex-col">
        <MapPlaceholder />
      </div>
      <div className="md:col-span-4 flex flex-col gap-4 h-full">
        <BiaxialBarChart />
        <div className="flex-1 flex flex-col min-h-0">
          <DataTable
            columns={columns}
            data={data}
            toolbarProps={{
              filterColumnId: "name",
            }}
            showPagination={false}
          />
        </div>
      </div>
      <div className="md:col-span-2 flex flex-col gap-4 h-full">
        <Card>
          <CardHeader>
            <CardTitle>Kolom 3, Baris 1</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Konten akan ditambahkan di sini.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Kolom 3, Baris 2</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Konten akan ditambahkan di sini.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
