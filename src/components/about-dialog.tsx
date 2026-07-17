"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"

interface AboutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AboutDialog({ open, onOpenChange }: AboutDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle className="text-2xl font-bold font-headline">Tentang Aplikasi</DialogTitle>
          <DialogDescription>
            Master Report Reskukar - Sistem Manajemen Data Perkara dan Master Data
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-8 pb-6">
            <section>
              <h3 className="text-lg font-semibold mb-3">Informasi Pengembang</h3>
              <div className="bg-muted p-4 rounded-lg text-sm space-y-2">
                <p><strong>Developed by:</strong> Elnath Splendidta, Gusti Roby, Redika Silalahi</p>
                <p><strong>Copyright:</strong> 2026</p>
              </div>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Penjabaran Fungsi Aplikasi</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Aplikasi Master Report Reskukar adalah sistem informasi terpadu yang dirancang khusus untuk memfasilitasi pendataan, pemantauan, dan manajemen laporan polisi serta data master strategis (Pertambangan, Perkebunan, dan Objek Lainnya). 
                Fungsi utamanya meliputi:
              </p>
              <ul className="list-disc pl-5 mt-3 text-sm text-muted-foreground space-y-2">
                <li><strong>Pemetaan Interaktif:</strong> Memvisualisasikan lokasi-lokasi strategis di seluruh wilayah menggunakan peta interaktif.</li>
                <li><strong>Manajemen Data Perkara:</strong> Mencatat, memantau, dan mencegah duplikasi laporan polisi berdasarkan parameter khusus antar setiap unit secara real-time.</li>
                <li><strong>Analisis dan Dasbor:</strong> Menyajikan grafik statistik dinamis untuk evaluasi penyelesaian kasus dan rasio sengketa wilayah.</li>
                <li><strong>Manajemen Hak Akses:</strong> Menerapkan Role-Based Access Control (RBAC) agar setiap personel hanya mengakses modul yang sesuai dengan tugas pokok dan fungsinya.</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Petunjuk Penggunaan</h3>
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-sm">1. Navigasi Utama</h4>
                  <p className="text-sm text-muted-foreground mt-1">Gunakan bilah menu di sebelah kiri untuk berpindah antar modul (Dashboard, Laporan Polisi, Pertambangan, dsb). Jika Anda mengakses lewat ponsel, menu berada di tombol navigasi atas.</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm">2. Pencarian dan Filter Data</h4>
                  <p className="text-sm text-muted-foreground mt-1">Di setiap tabel data, gunakan kotak pencarian untuk mencari nama atau nomor spesifik. Gunakan tombol <strong>Filter</strong> untuk menyaring data berdasarkan Kategori atau Lokasi.</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm">3. Ekspor Data</h4>
                  <p className="text-sm text-muted-foreground mt-1">Klik tombol <strong>Export</strong> berikon unduhan di pojok kanan atas tabel untuk menyimpan data yang sedang tampil ke dalam format Excel (.xlsx).</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm">4. Peta Geospasial</h4>
                  <p className="text-sm text-muted-foreground mt-1">Pada modul Pertambangan, Perkebunan, dan Lainnya, klik pada baris tabel untuk menyorot lokasi pada peta di sebelahnya secara otomatis. Lakukan klik ganda untuk membatalkan pilihan.</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm">5. Menambah Data Baru</h4>
                  <p className="text-sm text-muted-foreground mt-1">Gunakan tombol berikon <strong>[+]</strong> pada tabel untuk menambah data. Pada tabel Perkara, sistem akan otomatis menolak penyimpanan apabila ditemukan duplikasi nomor laporan atau kesamaan identitas pihak terkait.</p>
                </div>
              </div>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
