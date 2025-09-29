import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin } from 'lucide-react';

export function MapPlaceholder() {
  return (
    <Card className="h-[400px] lg:h-auto lg:min-h-[400px]">
      <CardHeader>
        <CardTitle>Peta Sebaran Objek</CardTitle>
      </CardHeader>
      <CardContent className="h-full pb-6">
        <div className="flex h-full w-full items-center justify-center rounded-lg border-2 border-dashed bg-card/50">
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
