import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { criminalCases, sectorObjects } from "@/lib/data";
import { Landmark, GanttChartSquare, ShieldHalf, AlertTriangle } from "lucide-react";

export default function DashboardPage() {
  const pertambanganCount = sectorObjects.filter(obj => obj.type === 'Pertambangan').length;
  const perkebunanCount = sectorObjects.filter(obj => obj.type === 'Perkebunan').length;
  const laporanCount = criminalCases.length;
  const sengketaCount = sectorObjects.filter(obj => obj.status === 'disputed').length;

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Objek Pertambangan
            </CardTitle>
            <Landmark className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pertambanganCount}</div>
            <p className="text-xs text-muted-foreground">
              Total objek terdaftar
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Objek Perkebunan
            </CardTitle>
            <GanttChartSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{perkebunanCount}</div>
            <p className="text-xs text-muted-foreground">
              Total objek terdaftar
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Laporan Polisi</CardTitle>
            <ShieldHalf className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{laporanCount}</div>
            <p className="text-xs text-muted-foreground">
              Terkait tambang & kebun
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sengketa Lahan</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sengketaCount}</div>
            <p className="text-xs text-muted-foreground">
              Objek dalam sengketa
            </p>
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-5 gap-4 flex-[5]">
        <div className="col-span-1 rounded-lg bg-card p-4">
            <p className="text-sm text-muted-foreground">Kolom Kiri</p>
        </div>
        <div className="col-span-3 rounded-lg bg-card p-4">
            <p className="text-sm text-muted-foreground">Kolom Tengah</p>
        </div>
        <div className="col-span-1 rounded-lg bg-card p-4">
            <p className="text-sm text-muted-foreground">Kolom Kanan</p>
        </div>
      </div>
    </div>
  );
}
