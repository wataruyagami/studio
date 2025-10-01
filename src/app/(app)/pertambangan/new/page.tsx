import { PertambanganForm } from '@/components/pertambangan/new-form';

export default function NewPertambanganPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">
            Tambah Objek Pertambangan
          </h2>
          <p className="text-muted-foreground">
            Isi formulir di bawah ini untuk menambahkan data objek pertambangan
            baru.
          </p>
        </div>
      </div>
      <PertambanganForm />
    </div>
  );
}
