
'use client';

import Image from 'next/image';
import { CriminalCase } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { FileText, User as UserIcon, Calendar, ShieldQuestion, FileInput, Fingerprint, Gavel, Scale, Info, Users, Briefcase, Clock, Microscope } from "lucide-react";
import { useMemo } from "react";
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { RadarChartPerkara } from './radar-chart-perkara';
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';

type DetailProps = {
  caseData: CriminalCase | null;
  data: CriminalCase[];
};

const DetailRow = ({ icon: Icon, label, value, valueClassName }: { icon: React.ElementType, label: string, value: React.ReactNode, valueClassName?: string }) => (
    <div className="flex items-start text-sm">
        <div className="flex items-center w-2/5 text-muted-foreground">
            <Icon className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="font-medium">{label}</span>
        </div>
        <div className={cn("w-3/5 text-foreground break-words", valueClassName)}>
            {value}
        </div>
    </div>
);

const SubmitterInfo = ({ item }: { item: CriminalCase }) => {
    const { reportedBy, createdAt } = item;
    if (!reportedBy) {
        return null;
    }
    const date = createdAt?.toDate ? createdAt.toDate() : (createdAt ? new Date(createdAt.seconds ? createdAt.seconds * 1000 : createdAt) : null);

    return (
        <Card className="bg-card/50 mt-auto">
            <CardHeader className="p-3">
                <CardTitle className="text-sm font-medium">Informasi Pengirim</CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0">
                <div className="flex items-center space-x-3">
                    <Avatar className="h-9 w-9">
                        <AvatarFallback>{reportedBy.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="text-sm font-semibold">{reportedBy.name}</p>
                        <p className="text-xs text-muted-foreground">{reportedBy.pangkat} / NRP {reportedBy.nrp}</p>
                         <p className="text-xs text-muted-foreground">{reportedBy.unit}</p>
                    </div>
                </div>
                {date && (
                    <div className="flex items-center text-xs text-muted-foreground mt-2">
                        <Clock className="h-3 w-3 mr-1.5" />
                        <span>Dikirim {formatDistanceToNow(date, { addSuffix: true, locale: id })}</span>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export function LaporanPolisiDetail({ caseData, data }: DetailProps) {

  if (caseData) {
    const dateValue = caseData.tanggal_laporan as any;
    const date = dateValue?.toDate ? dateValue.toDate() : new Date(dateValue);

    return (
        <div className="flex flex-col h-full">
            <CardHeader className="p-4">
                <CardTitle className="text-base flex items-center"><FileInput className="mr-2 h-4 w-4"/> Detail Laporan Perkara</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 flex-1 space-y-4 overflow-y-auto">
                <Card className="bg-muted/30">
                    <CardContent className="p-4 pt-4 space-y-3">
                         <DetailRow icon={Fingerprint} label="Nomor LP" value={caseData.nomor_laporan} valueClassName="font-semibold" />
                         <DetailRow icon={Info} label="Jenis Laporan" value={caseData.jenis_laporan} />
                         <DetailRow icon={Calendar} label="Tanggal Laporan" value={date.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })} />
                         <DetailRow icon={Gavel} label="Perkara" value={caseData.perkara} />
                         <DetailRow icon={Scale} label="Pasal" value={caseData.pasal || "-"} />
                         <DetailRow icon={Briefcase} label="Status" value={<Badge variant={caseData.status_perkara === 'P21' ? 'default' : ['Lidik', 'Sidik'].includes(caseData.status_perkara) ? 'outline' : 'destructive'} className={cn(caseData.status_perkara === 'P21' ? 'bg-green-500 hover:bg-green-600' : '', caseData.status_perkara === 'Sidik' ? 'border-amber-500 text-amber-500' : '')}>{caseData.status_perkara}</Badge>} />
                         <DetailRow icon={Microscope} label="Unit" value={caseData.unit} />
                    </CardContent>
                </Card>

                <Card className="bg-muted/30">
                     <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-base flex items-center"><Users className="mr-2 h-4 w-4"/> Pihak Terlibat</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-2 space-y-3">
                         <DetailRow icon={UserIcon} label="Pelapor" value={caseData.pelapor.nama} />
                         <DetailRow icon={Info} label="Status Pelapor" value={caseData.pelapor.status} />
                         <DetailRow icon={ShieldQuestion} label="Terlapor" value={caseData.terlapor.nama} />
                    </CardContent>
                </Card>

                <Card className="bg-muted/30 flex flex-col h-56">
                    <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-base flex items-center"><FileText className="mr-2 h-4 w-4"/> Kronologi</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-2 flex-1 overflow-hidden">
                        <ScrollArea className="h-full">
                            <p className="text-sm text-muted-foreground pr-4">{caseData.kronologi}</p>
                        </ScrollArea>
                    </CardContent>
                </Card>

                {caseData.keterangan_penyidik && (
                    <Card className="bg-muted/30 flex flex-col h-44">
                        <CardHeader className="p-4 pb-2">
                            <CardTitle className="text-base flex items-center"><FileText className="mr-2 h-4 w-4"/> Keterangan Penyidik</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-2 flex-1 overflow-hidden">
                            <ScrollArea className="h-full">
                                <p className="text-sm text-muted-foreground pr-4">{caseData.keterangan_penyidik}</p>
                            </ScrollArea>
                        </CardContent>
                    </Card>
                )}

            </CardContent>
            <div className="p-4 pt-0">
                <SubmitterInfo item={caseData} />
            </div>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-full p-4 space-y-4">
        <Card className="flex-1 bg-muted/30 flex flex-col">
            <CardHeader>
            <CardTitle className="text-base">Distribusi Status Perkara per Unit</CardTitle>
            </CardHeader>
            <CardContent className="flex-1">
                <RadarChartPerkara data={data} />
            </CardContent>
        </Card>
      <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg bg-muted/30 mt-auto">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Pilih laporan dari tabel untuk melihat detail lengkapnya di sini.</p>
      </div>
    </div>
  );
}
