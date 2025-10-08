
'use client';

import { Card, CardContent } from "@/components/ui/card";
import { FolderKanban, HandHelping, Briefcase, Microscope, Scale } from "lucide-react";
import Link from "next/link";

const units = [
  { name: 'Pidum', icon: FolderKanban, description: 'Pidana Umum' },
  { name: 'PPA', icon: HandHelping, description: 'Perlindungan Perempuan & Anak' },
  { name: 'Eksus', icon: Briefcase, description: 'Ekonomi Khusus' },
  { name: 'Tipidter', icon: Microscope, description: 'Tindak Pidana Tertentu' },
  { name: 'Tipidkor', icon: Scale, description: 'Tindak Pidana Korupsi' },
];

export default function SelectUnitPage() {
  return (
    <div className="flex flex-col items-center justify-center h-full p-4 md:p-6 bg-background">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold font-headline tracking-tight">
          Pilih Unit Investigasi
        </h1>
        <p className="text-muted-foreground mt-2 max-w-lg mx-auto">
          Pilih unit yang akan menangani laporan perkara ini. Klasifikasi yang tepat akan mempercepat proses penanganan.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 w-full max-w-7xl">
        {units.map((unit) => {
            const Icon = unit.icon;
            return (
                <Link key={unit.name} href={`/laporan-polisi/new?unit=${unit.name}`}>
                    <Card className="hover:bg-muted/50 hover:border-accent transition-all duration-300 transform hover:-translate-y-1 cursor-pointer">
                        <CardContent className="flex flex-col items-center justify-center p-8 aspect-square">
                        <Icon className="w-16 h-16 mb-4 text-accent" />
                        <h2 className="text-lg font-semibold text-center">{unit.name}</h2>
                        <p className="text-sm text-muted-foreground text-center mt-1">
                            {unit.description}
                        </p>
                        </CardContent>
                    </Card>
                </Link>
            )
        })}
      </div>
    </div>
  );
}

    