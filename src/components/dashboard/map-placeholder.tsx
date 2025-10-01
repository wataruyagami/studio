import { Map } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function MapPlaceholder() {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle>Peta Sebaran Objek</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col items-center justify-center bg-muted/50 rounded-b-lg">
        <div className="text-center p-4">
            <Map className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">Peta Interaktif Akan Ditampilkan di Sini</p>
        </div>
      </CardContent>
    </Card>
  );
}
