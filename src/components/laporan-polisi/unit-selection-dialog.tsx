
'use client';

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card";
import { FolderKanban, HandHelping, Briefcase, Microscope, Scale } from "lucide-react";
import { useRouter } from "next/navigation";

type UnitSelectionDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

const units = [
  { name: 'Pidum', icon: FolderKanban, description: 'Pidana Umum' },
  { name: 'PPA', icon: HandHelping, description: 'Perlindungan Perempuan & Anak' },
  { name: 'Eksus', icon: Briefcase, description: 'Ekonomi Khusus' },
  { name: 'Tipidter', icon: Microscope, description: 'Tindak Pidana Tertentu' },
  { name: 'Tipidkor', icon: Scale, description: 'Tindak Pidana Korupsi' },
];

export function UnitSelectionDialog({ open, onOpenChange }: UnitSelectionDialogProps) {
  const router = useRouter();

  const handleUnitSelect = (unitName: string) => {
    router.push(`/laporan-polisi/new?unit=${unitName}`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[825px]">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold font-headline tracking-tight">Pilih Unit Investigasi</DialogTitle>
          <DialogDescription className="text-center max-w-lg mx-auto">
            Pilih unit yang akan menangani laporan perkara ini. Klasifikasi yang tepat akan mempercepat proses penanganan.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 py-4">
            {units.map((unit) => {
                const Icon = unit.icon;
                return (
                    <Card 
                        key={unit.name} 
                        className="hover:bg-muted/50 hover:border-accent transition-all duration-300 transform hover:-translate-y-1 cursor-pointer"
                        onClick={() => handleUnitSelect(unit.name)}
                    >
                        <CardContent className="flex flex-col items-center justify-center p-6 aspect-square">
                            <Icon className="w-12 h-12 mb-3 text-accent" />
                            <h2 className="text-md font-semibold text-center">{unit.name}</h2>
                            <p className="text-xs text-muted-foreground text-center mt-1">
                                {unit.description}
                            </p>
                        </CardContent>
                    </Card>
                )
            })}
        </div>
      </DialogContent>
    </Dialog>
  )
}
