
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MapPlaceholder } from "@/components/dashboard/map-placeholder";
import { BiaxialBarChart } from "@/components/pertambangan/biaxial-bar-chart";

export default function PertambanganPage() {
  return (
    <div className="h-page p-4 md:p-6">
      <div className="h-full grid grid-cols-1 md:grid-cols-10 gap-4">
        {/* Kolom 1 */}
        <div className="md:col-span-3 flex flex-col h-full overflow-hidden">
          <MapPlaceholder />
        </div>

        {/* Kolom 2 (Dibagi menjadi 2 baris) */}
        <div className="md:col-span-4 grid grid-rows-4 gap-4 h-full overflow-hidden">
          <Card className="row-span-1 p-2">
            <CardContent className="p-0.5 h-full">
              <BiaxialBarChart />
            </CardContent>
          </Card>
          <Card className="row-span-3">
            <CardContent className="p-6 h-full flex items-center justify-center overflow-hidden">
              <p className="text-muted-foreground">Kolom 2, Baris 2</p>
            </CardContent>
          </Card>
        </div>


        {/* Kolom 3 */}
        <Card className="md:col-span-3 flex flex-col h-full overflow-hidden">
          <ScrollArea className="flex-1">
            <CardContent className="p-6">
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">Kolom 3</p>
              </div>
            </CardContent>
          </ScrollArea>
        </Card>
      </div>
    </div>
  );
}
