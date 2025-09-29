import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Landmark, GanttChartSquare, ShieldHalf, AlertTriangle } from 'lucide-react';
import { criminalCases, sectorObjects } from '@/lib/data';

export function StatsCards() {
  const totalMining = sectorObjects.filter(s => s.type === 'Pertambangan').length;
  const totalPlantation = sectorObjects.filter(s => s.type === 'Perkebunan').length;
  const totalCases = criminalCases.length;
  const disputedObjects = sectorObjects.filter(s => s.status === 'disputed').length;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Objek Pertambangan</CardTitle>
          <Landmark className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalMining}</div>
          <p className="text-xs text-muted-foreground">Total objek terdaftar</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Objek Perkebunan</CardTitle>
          <GanttChartSquare className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalPlantation}</div>
          <p className="text-xs text-muted-foreground">Total objek terdaftar</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Laporan Polisi</CardTitle>
          <ShieldHalf className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalCases}</div>
          <p className="text-xs text-muted-foreground">Terkait tambang & kebun</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Sengketa Lahan</CardTitle>
          <AlertTriangle className="h-4 w-4 text-destructive" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{disputedObjects}</div>
          <p className="text-xs text-muted-foreground">Objek dalam sengketa</p>
        </CardContent>
      </Card>
    </div>
  );
}
