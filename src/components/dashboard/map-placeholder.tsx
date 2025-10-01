import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin } from 'lucide-react';

export function MapPlaceholder() {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle>Peta Sebaran Objek</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 pb-6">
        <div className="flex h-full min-h-[300px] w-full items-center justify-center rounded-lg border-2 border-dashed bg-card/50">
          <div className="text-center text-muted-foreground">
            <MapPin className="mx-auto h-12 w-12" />
            <p className="mt-2 font-semibold">Interactive GIS Map Placeholder</p>
            <p className="text-sm">Map will be rendered here.</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
