import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PertambanganPage() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-10 gap-4">
      <div className="md:col-span-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Kolom 1, Baris 1</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Konten akan ditambahkan di sini.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Kolom 1, Baris 2</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Konten akan ditambahkan di sini.</p>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-3 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Kolom 2, Baris 1</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Konten akan ditambahkan di sini.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Kolom 2, Baris 2</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Konten akan ditambahkan di sini.</p>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-3 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Kolom 3, Baris 1</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Konten akan ditambahkan di sini.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Kolom 3, Baris 2</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Konten akan ditambahkan di sini.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
