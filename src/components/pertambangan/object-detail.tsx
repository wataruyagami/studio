
'use client';

import { SectorObject } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Building, MapPin, Tag, User, Hash, Calendar, Layers } from "lucide-react";
import { useMemo } from "react";

type ObjectDetailProps = {
  object: SectorObject | null;
  data: SectorObject[];
};

const StatusBadge = ({ status }: { status: SectorObject['status'] }) => {
    const variant: 'default' | 'secondary' | 'destructive' | 'outline' =
      status === 'active'
        ? 'default'
        : status === 'disputed'
        ? 'destructive'
        : 'secondary';
    
    const statusColor = status === 'active' ? 'bg-green-500 hover:bg-green-600' : '';
  
    return <Badge variant={variant} className={statusColor}>{status}</Badge>;
};

const DetailRow = ({ icon, label, value }: { icon: React.ElementType, label: string, value: React.ReactNode }) => (
    <div className="flex items-start text-sm">
        <div className="flex items-center w-1/3 text-muted-foreground">
            <icon className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="font-medium">{label}</span>
        </div>
        <div className="w-2/3 text-foreground break-words">
            {value}
        </div>
    </div>
);

const StatsCard = ({ label, value }: { label: string, value: string }) => (
    <Card className="bg-card/50">
        <CardHeader className="p-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
            <p className="text-xl font-bold">{value}</p>
        </CardContent>
    </Card>
);

export function ObjectDetail({ object, data }: ObjectDetailProps) {
  const stats = useMemo(() => {
    const subTypeCounts = data.reduce((acc, obj) => {
        acc[obj.subType] = (acc[obj.subType] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const locationCounts = data.reduce((acc, obj) => {
        acc[obj.location] = (acc[obj.location] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const mostCommonSubType = Object.entries(subTypeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    const mostCommonLocation = Object.entries(locationCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    
    return { mostCommonSubType, mostCommonLocation };
  }, [data]);


  if (object) {
    return (
      <CardContent className="p-4 space-y-4">
        <div className="space-y-1">
            <h3 className="text-lg font-semibold leading-none">{object.name}</h3>
            <p className="text-sm text-muted-foreground">{object.subType}</p>
        </div>
        <div className="space-y-3">
            <DetailRow icon={MapPin} label="Lokasi" value={object.location} />
            <DetailRow icon={User} label="Pemilik" value={object.owner} />
            <DetailRow icon={Tag} label="Status" value={<StatusBadge status={object.status} />} />
            <DetailRow icon={Building} label="Tipe Sektor" value={object.type} />
            <DetailRow icon={Layers} label="Luas" value={`${object.area} Ha`} />
            <DetailRow icon={Calendar} label="Aktivitas Terakhir" value={new Date(object.lastActivity).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric'})} />
            <DetailRow icon={Hash} label="ID Objek" value={object.id} />
        </div>
      </CardContent>
    );
  }

  return (
     <CardContent className="p-4 space-y-4">
        <h3 className="text-lg font-semibold leading-none mb-4">Statistik Objek</h3>
        <div className="grid grid-cols-1 gap-4">
            <StatsCard label="Kategori Objek Terbanyak" value={stats.mostCommonSubType} />
            <StatsCard label="Kecamatan Terbanyak" value={stats.mostCommonLocation} />
        </div>
        <div className="flex flex-col items-center justify-center text-center p-8 mt-4 rounded-lg bg-muted/30">
            <p className="text-sm text-muted-foreground">Pilih item dari tabel atau peta untuk melihat detail lengkapnya di sini.</p>
        </div>
     </CardContent>
  );
}
