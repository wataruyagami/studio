import { PerkebunanForm } from '@/components/perkebunan/new-form';

export default function NewPerkebunanPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">
            Tambah Objek Perkebunan
          </h2>
          <p className="text-muted-foreground">
            Isi formulir di bawah ini untuk menambahkan data objek perkebunan
            baru.
          </p>
        </div>
      </div>
      <PerkebunanForm />
    </div>
  );
}
