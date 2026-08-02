'use client';

import React, { useCallback } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MapComponent } from "@/components/map";
import { exportToExcel } from '@/lib/export-utils';
import { generateSectorPdfReport } from '@/lib/pdf-export-utils';
import { BarChartLainnya } from "@/components/lainnya/bar-chart-lainnya";
import { DataTable } from "@/components/data-table/data-table";
import { columns } from "@/components/lainnya/columns";
import type { SectorObject } from '@/lib/types';
import { ObjectDetailLainnya } from '@/components/lainnya/object-detail-lainnya';
import { useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc, deleteDoc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useFirebase } from '@/firebase/provider';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

const KUTAI_KARTANEGARA_CENTER = {lat: -0.444, lng: 116.992};

export default function LainnyaPage() {
  const { firestore } = useFirebase();
  const router = useRouter();

  const lainnyaQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'others'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data, isLoading } = useCollection<SectorObject>(lainnyaQuery);

  const chartRef = React.useRef<HTMLDivElement>(null);
  const [selectedObject, setSelectedObject] = React.useState<SectorObject | null>(null);
  const [hoveredObject, setHoveredObject] = React.useState<SectorObject | null>(null);
  const [mapCenter, setMapCenter] = React.useState(KUTAI_KARTANEGARA_CENTER);
  const [mapZoom, setMapZoom] = React.useState(8);
  const { toast } = useToast();

  const handleDelete = useCallback(async (id: string) => {
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'others', id));
      toast({
        title: 'Data Dihapus',
        description: 'Data objek lainnya berhasil dihapus.',
      });
      if (selectedObject?.id === id) setSelectedObject(null);
    } catch (error) {
      console.error("Error deleting document:", error);
      toast({
        variant: 'destructive',
        title: 'Gagal Menghapus',
        description: 'Terjadi kesalahan saat menghapus data.',
      });
    }
  }, [firestore, toast, selectedObject]);

  const tableColumns = React.useMemo(() => columns({ onDelete: handleDelete }), [handleDelete]);

  React.useEffect(() => {
    if (selectedObject && selectedObject.latitude && selectedObject.longitude) {
      setMapCenter({ lat: selectedObject.latitude, lng: selectedObject.longitude });
      setMapZoom(14);
    }
  }, [selectedObject]);

  const handleExport = () => {
    if (!data) return;
    const exportData = data.map(item => ({
        'Nama Perusahaan': item.name,
        'Pemilik': item.owner || '',
        'Kategori': item.subType || '',
        'Legalitas': item.legalStatus || 'Belum diketahui',
        'Alamat': item.location || '',
        'Koordinat': `${item.latitude}, ${item.longitude}`,
        'Deskripsi': item.description || '',
    }));
    exportToExcel(exportData, 'Data_Lainnya');
  };

  const handleExportPdf = async () => {
    if (!data) return;
    toast({
      title: 'Menyiapkan Laporan PDF...',
      description: 'Mohon tunggu, sedang menyusun grafik dan tabel data detail.',
    });
    try {
      await generateSectorPdfReport({
        title: 'Laporan Data Objek Lainnya',
        subtitle: 'SATRESKRIM POLRES KUTAI KARTANEGARA',
        data,
        chartElement: chartRef.current,
        filename: `Laporan_Data_Lainnya_${new Date().toISOString().slice(0, 10)}`,
      });
      toast({
        title: 'Ekspor PDF Berhasil',
        description: 'Laporan PDF data objek lainnya berhasil diunduh.',
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        variant: 'destructive',
        title: 'Gagal Ekspor PDF',
        description: 'Terjadi kesalahan saat membuat laporan PDF.',
      });
    }
  };

  const handleRowClick = useCallback((row: any) => {
    const clickedObject = row.original as SectorObject;
    setSelectedObject(prev => (prev && prev.id === clickedObject.id) ? null : clickedObject);
    if (selectedObject && selectedObject.id === clickedObject.id) {
        setMapCenter(KUTAI_KARTANEGARA_CENTER);
        setMapZoom(8);
    }
  }, [selectedObject]);

  const handleMarkerClick = useCallback((markerId: string) => {
    const clickedObject = data?.find(d => d.id === markerId);
    if (clickedObject) {
      setSelectedObject(prev => (prev && prev.id === clickedObject.id) ? null : clickedObject);
      if (selectedObject && selectedObject.id === clickedObject.id) {
          setMapCenter(KUTAI_KARTANEGARA_CENTER);
          setMapZoom(8);
      }
    }
  }, [data, selectedObject]);
  
  const markers = data?.map(d => ({
    lat: d.latitude,
    lng: d.longitude,
    id: d.id,
    name: d.name,
    subType: d.subType,
    location: d.location,
  })) ?? [];

  const displayId = selectedObject?.id || hoveredObject?.id;

  return (
    <div className="h-page flex flex-col p-4 md:p-6">
        <div className="flex-1 grid grid-cols-1 md:grid-cols-10 gap-4 overflow-hidden">
        {/* Kolom 1 */}
        <div className="md:col-span-3 flex flex-col h-full overflow-hidden">
          <MapComponent 
            markers={markers} 
            selectedMarkerId={displayId} 
            onMarkerClick={handleMarkerClick}
            center={mapCenter}
            zoom={mapZoom}
          />
        </div>

        {/* Kolom 2 */}
        <div className="md:col-span-4 flex flex-col md:grid md:grid-rows-4 gap-4 h-full overflow-hidden">
          <Card className="row-span-1 p-2 hidden md:block">
            <CardContent className="p-0.5 h-full" ref={chartRef}>
              <BarChartLainnya data={data || []} />
            </CardContent>
          </Card>
          <Card className="flex-1 md:row-span-3 flex flex-col overflow-hidden">
            <CardContent className="p-2 h-full flex flex-col">
              {isLoading ? (
                  <div className="space-y-4 h-full">
                    <div className="flex justify-between">
                      <Skeleton className="h-8 w-[200px]" />
                      <Skeleton className="h-8 w-32" />
                    </div>
                    <Skeleton className="h-full w-full" />
                  </div>
              ) : (
                <DataTable
                  columns={tableColumns}
                  data={data || []}
                  toolbarProps={{
                    filterColumnId: "name",
                    filterColumns: [
                      { columnId: "subType", title: "Filter by Kategori" },
                      { columnId: "location", title: "Filter by Lokasi" }
                    ],
                    addHref: '/lainnya/new',
                    addLabel: 'Tambah Entitas'
                  }}
                  onExport={handleExport}
                  onExportPdf={handleExportPdf}
                  onRowClick={handleRowClick}
                  selectedRowId={selectedObject?.id}
                  onRowHover={(row) => setHoveredObject(row ? row.original as SectorObject : null)}
                  attentionRowIds={new Set((data || []).filter(d => d.hasAtensi).map(d => d.id))}
                />
              )}
            </CardContent>
          </Card>
        </div>


        {/* Kolom 3 */}
        <Card className="md:col-span-3 flex flex-col h-full overflow-hidden">
          <ScrollArea className="flex-1">
            <ObjectDetailLainnya object={selectedObject} data={data || []} hoveredObject={hoveredObject} />
          </ScrollArea>
        </Card>
      </div>
    </div>
  );
}
