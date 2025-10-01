import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Landmark, List, FileText } from "lucide-react";
import { MapPlaceholder } from "@/components/dashboard/map-placeholder";

export default function DashboardPage() {
  return (
    <div className="flex flex-col h-full space-y-4 p-4 md:p-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 flex-[1]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Card 1
            </CardTitle>
            <Landmark className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">...</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Card 2
            </CardTitle>
            <Landmark className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">...</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Card 3
            </CardTitle>
            <Landmark className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">...</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Card 4
            </CardTitle>
            <Landmark className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">...</div>
          </CardContent>
        </Card>
      </div>
      <div className="grid lg:grid-cols-4 gap-4 flex-[5]">
        <Card className="lg:col-span-1 flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <List className="h-4 w-4" />
              Daftar Objek
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 text-sm text-muted-foreground">
            <p>Daftar data objek akan ditampilkan di sini. Pengguna dapat memilih item untuk melihat detailnya.</p>
          </CardContent>
        </Card>
        <div className="lg:col-span-2">
            <MapPlaceholder />
        </div>
        <Card className="lg:col-span-1 flex flex-col">
            <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Detail Objek
                </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 text-sm text-muted-foreground">
                <p>Pilih salah satu item dari daftar di sebelah kiri untuk melihat detail lengkapnya di sini.</p>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
