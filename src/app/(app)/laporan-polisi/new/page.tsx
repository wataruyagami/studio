import { LaporanPolisiForm } from '@/components/laporan-polisi/new-form';

export default function NewLaporanPolisiPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">
            Tambah Laporan Perkara Baru
          </h2>
          <p className="text-muted-foreground">
            Isi formulir di bawah ini untuk membuat laporan perkara baru.
          </p>
        </div>
      </div>
      <LaporanPolisiForm />
    </div>
  );
}
