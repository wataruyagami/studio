
'use client';

import Image from 'next/image';
import { CriminalCase } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { FileText, User as UserIcon, Calendar, ShieldQuestion, FileInput, Fingerprint, Gavel, Scale, Info, Users, Briefcase } from "lucide-react";
import { useMemo } from "react";
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';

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

const StatsCard = ({ label, value }: { label: string, value: string }) => (
    <Card className="bg-muted/30">
        <CardContent className="p-4">
             <p className="text-sm text-muted-foreground">{label}</p>
             <p className="text-xl font-bold">{value}</p>
        </CardContent>
    </Card>
);

const SubmitterInfo = ({ submitter }: { submitter: CriminalCase['reportedBy'] | undefined }) => {
    if (!submitter) {
        return null;
    }
    return (
        <Card className="bg-card/50 mt-auto">
            <CardHeader className="p-3">
                <CardTitle className="text-sm font-medium">Informasi Pengirim</CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0">
                <div className="flex items-center space-x-3">
                    <Avatar className="h-9 w-9">
                        {/* <AvatarImage src={submitter.avatar} alt={submitter.name} /> */}
                        <AvatarFallback>{submitter.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="text-sm font-semibold">{submitter.name}</p>
                        <p className="text-xs text-muted-foreground">{submitter.pangkat} / NRP {submitter.nrp}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export function LaporanPolisiDetail({ caseData, data }: DetailProps) {
  const stats = useMemo(() => {
    const totalCases = data.length;
    const activeCases = data.filter(c => c.status_perkara === 'Lidik' || c.status_perkara === 'Sidik').length;
    const statusCounts = data.reduce((acc, c) => {
        acc[c.status_perkara] = (acc[c.status_perkara] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);
    const mostCommonStatus = Object.entries(statusCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

    return { totalCases, activeCases, mostCommonStatus };
  }, [data]);


  if (caseData) {
    return (
        <div className="flex flex-col h-full">
            <CardContent className="p-4 flex-1 space-y-4 overflow-y-auto">
                {caseData.evidencePhotoUrl && (
                    <div className="relative aspect-video w-full rounded-lg overflow-hidden border">
                         <Image src={caseData.evidencePhotoUrl} alt={`Bukti untuk ${caseData.nomor_laporan}`} layout="fill" objectFit="cover" data-ai-hint="evidence crime" />
                    </div>
                )}
                
                <Card className="bg-muted/30">
                     <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-base flex items-center"><FileInput className="mr-2 h-4 w-4"/> Detail Laporan</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-2 space-y-3">
                         <DetailRow icon={Fingerprint} label="Nomor LP" value={caseData.nomor_laporan} valueClassName="font-semibold" />
                         <DetailRow icon={Info} label="Jenis Laporan" value={caseData.jenis_laporan} />
                         <DetailRow icon={Calendar} label="Tanggal Laporan" value={new Date(caseData.tanggal_laporan).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })} />
                         <DetailRow icon={Gavel} label="Perkara" value={caseData.perkara} />
                         <DetailRow icon={Scale} label="Pasal" value={caseData.pasal || "-"} />
                         <DetailRow icon={Briefcase} label="Status" value={<Badge variant={caseData.status_perkara === 'P21' ? 'default' : caseData.status_perkara === 'Lidik' || caseData.status_perkara === 'Sidik' ? 'outline' : 'destructive'} className={caseData.status_perkara === 'P21' ? 'bg-green-500' : ''}>{caseData.status_perkara}</Badge>} />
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
                <SubmitterInfo submitter={caseData.reportedBy} />
            </div>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-full p-4 space-y-4">
      <div>
        <h3 className="text-lg font-semibold leading-none mb-4">Statistik Perkara</h3>
        <div className="grid grid-cols-2 gap-4">
          <StatsCard label="Total Perkara" value={stats.totalCases.toString()} />
          <StatsCard label="Perkara Aktif" value={stats.activeCases.toString()} />
          <StatsCard label="Status Terbanyak" value={stats.mostCommonStatus} />
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 rounded-lg bg-muted/30">
          <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Pilih laporan dari tabel untuk melihat detail lengkapnya di sini.</p>
      </div>
    </div>
  );
}

    