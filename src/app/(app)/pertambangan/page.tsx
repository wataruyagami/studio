
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function PertambanganPage() {
  return (
    <div className="h-full w-full grid grid-cols-1 md:grid-cols-10 gap-4">
      {/* Kolom 1 */}
      <Card className="md:col-span-3 flex flex-col">
        <ScrollArea className="flex-1">
          <CardContent className="p-6">
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground">Kolom 1</p>
            </div>
          </CardContent>
        </ScrollArea>
      </Card>

      {/* Kolom 2 */}
      <Card className="md:col-span-4 flex flex-col">
        <ScrollArea className="flex-1">
          <CardContent className="p-6">
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground">Kolom 2</p>
            </div>
          </CardContent>
        </ScrollArea>
      </Card>

      {/* Kolom 3 */}
      <Card className="md:col-span-3 flex flex-col">
        <ScrollArea className="flex-1">
          <CardContent className="p-6">
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground">Kolom 3</p>
            </div>
          </CardContent>
        </ScrollArea>
      </Card>
    </div>
  );
}
