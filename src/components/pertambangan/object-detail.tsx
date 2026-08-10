
'use client';

import Image from 'next/image';
import { SectorObject, User } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "../ui/card";
import { Badge } from "../ui/badge";
import { Separator } from "../ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Building, MapPin, Tag, User as UserIcon, Hash, Globe, FileText, BarChart2, MousePointerClick, Clock } from "lucide-react";
import { useMemo } from "react";
import { users } from '@/lib/data';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { RadarChartComponent } from './radar-chart';
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';
import { useUser } from '@/hooks/use-user';
import { useFirebase } from '@/firebase/provider';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type ObjectDetailProps = {
  object: SectorObject | null;
  data: SectorObject[];
  hoveredObject: SectorObject | null;
};

const StatusBadge = ({ status }: { status: SectorObject['status'] }) => {
    const variant: 'default' | 'secondary' | 'destructive' | 'outline' =
      status === 'active'
        ? 'default'
        : status === 'disputed'
        ? 'destructive'
        : 'secondary';
    
    const statusColor = status === 'active' ? 'bg-green-500 hover:bg-green-600' : '';
  
    return <Badge variant={variant} className={cn(statusColor)}>{status}</Badge>;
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

const SubmitterInfo = ({ item }: { item: SectorObject }) => {
    const { submittedBy, createdAt } = item;
    if (!submittedBy) {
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
                        <AvatarFallback>{submittedBy.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="text-sm font-semibold">{submittedBy.name}</p>
                        <p className="text-xs text-muted-foreground">{submittedBy.pangkat} / NRP {submittedBy.nrp}</p>
                        <p className="text-xs text-muted-foreground">{submittedBy.unit}</p>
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

import { canGiveAttention } from '@/lib/role-permissions';

const AtensiSection = ({ item, collectionName }: { item: SectorObject, collectionName: string }) => {
    const { user } = useUser();
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [isEditing, setIsEditing] = useState(false);
    const [comment, setComment] = useState(item.atensiComment || '');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isAuthorized = canGiveAttention(user);

    const handleSave = async (hasAtensi: boolean) => {
        if (!firestore) return;
        setIsSubmitting(true);
        try {
            const ref = doc(firestore, collectionName, item.id);
            await updateDoc(ref, {
                hasAtensi,
                atensiComment: hasAtensi ? comment : '',
                atensiUpdatedAt: serverTimestamp()
            });
            setIsEditing(false);
            if (!hasAtensi) setComment('');
            toast({
                title: 'Atensi Diperbarui',
                description: 'Status atensi berhasil disimpan.',
            });
        } catch (error) {
            console.error(error);
            toast({
                variant: 'destructive',
                title: 'Gagal',
                description: 'Gagal memperbarui atensi.',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!item.hasAtensi && !isAuthorized) return null;

    return (
        <Card className={cn("bg-card/50", item.hasAtensi ? "border-destructive/50" : "")}>
            <CardHeader className="p-3 bg-muted/20 flex flex-row items-center justify-between">
                <CardTitle className={cn("text-sm font-medium flex items-center", item.hasAtensi ? "text-destructive" : "")}>
                    {item.hasAtensi ? <AlertCircle className="w-4 h-4 mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                    Atensi Pimpinan
                </CardTitle>
                {isAuthorized && !isEditing && (
                    <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                        {item.hasAtensi ? 'Edit Atensi' : 'Berikan Atensi'}
                    </Button>
                )}
            </CardHeader>
            <CardContent className="p-3">
                {isEditing ? (
                    <div className="space-y-3">
                        <Textarea 
                            placeholder="Tuliskan spesifik atensi pimpinan terhadap data ini..." 
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            className="text-sm"
                        />
                        <div className="flex space-x-2 justify-end">
                            {item.hasAtensi && (
                                <Button variant="destructive" size="sm" onClick={() => handleSave(false)} disabled={isSubmitting}>
                                    Cabut Atensi
                                </Button>
                            )}
                            <Button variant="secondary" size="sm" onClick={() => setIsEditing(false)} disabled={isSubmitting}>
                                Batal
                            </Button>
                            <Button size="sm" onClick={() => handleSave(true)} disabled={isSubmitting || !comment.trim()}>
                                Simpan Atensi
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="text-sm">
                        {item.hasAtensi ? (
                            <p className="whitespace-pre-wrap">{item.atensiComment}</p>
                        ) : (
                            <p className="text-muted-foreground italic">Belum ada atensi pimpinan.</p>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export function ObjectDetail({ object, data, hoveredObject }: ObjectDetailProps) {
  const displayObject = object || hoveredObject;

  const stats = useMemo(() => {
    const subTypeCounts = data.reduce((acc, obj) => {
        if(obj.type === 'Pertambangan') {
            acc[obj.subType] = (acc[obj.subType] || 0) + 1;
        }
        return acc;
    }, {} as Record<string, number>);

    const locationCounts = data.reduce((acc, obj) => {
        if(obj.type === 'Pertambangan') {
            acc[obj.location] = (acc[obj.location] || 0) + 1;
        }
        return acc;
    }, {} as Record<string, number>);

    const mostCommonSubType = Object.entries(subTypeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    const mostCommonLocation = Object.entries(locationCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    
    return { mostCommonSubType, mostCommonLocation };
  }, [data]);


  if (displayObject) {
    return (
        <div className="flex flex-col h-full">
            <CardHeader>
                <CardTitle className="text-base flex items-center"><Building className="mr-2 h-4 w-4"/> Detail Objek Pertambangan</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 flex-1 space-y-4 overflow-y-auto">
                {displayObject.imageUrl && (
                    <div className="relative aspect-video w-full rounded-lg overflow-hidden border">
                         <Image src={displayObject.imageUrl} alt={displayObject.name} fill objectFit="cover" sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" data-ai-hint="mining site" />
                    </div>
                )}
                
                <Card className="bg-muted/30">
                    <CardContent className="p-4 space-y-3">
                         <DetailRow icon={Building} label="Perusahaan" value={displayObject.name} valueClassName="font-semibold" />
                         <DetailRow icon={UserIcon} label="Pemilik" value={displayObject.owner} />
                         <DetailRow icon={BarChart2} label="Jenis Objek" value={displayObject.subType} />
                         <DetailRow icon={FileText} label="Legalitas" value={
                             <Badge variant={displayObject.legalStatus === 'Legal' ? 'default' : displayObject.legalStatus === 'Illegal' ? 'destructive' : 'secondary'}>
                                 {displayObject.legalStatus || 'Belum diketahui'}
                             </Badge>
                         } />
                    </CardContent>
                </Card>

                <Card className="bg-muted/30">
                     <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-base flex items-center"><MapPin className="mr-2 h-4 w-4"/> Lokasi</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-2 space-y-3">
                         <DetailRow icon={MapPin} label="Alamat" value={displayObject.location} />
                         <DetailRow icon={Globe} label="Koordinat" value={`${displayObject.latitude}, ${displayObject.longitude}`} />
                    </CardContent>
                </Card>
                
                {displayObject.description && (
                    <Card className="bg-muted/30 flex flex-col h-44">
                        <CardHeader className="p-4 pb-2">
                            <CardTitle className="text-base flex items-center"><FileText className="mr-2 h-4 w-4"/> Keterangan</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-2 flex-1 overflow-hidden">
                            <ScrollArea className="h-full">
                                <p className="text-sm text-muted-foreground pr-4">{displayObject.description}</p>
                            </ScrollArea>
                        </CardContent>
                    </Card>
                )}
                
                <AtensiSection item={displayObject} collectionName="minings" />
            </CardContent>
            <div className="p-4 pt-0">
                <SubmitterInfo item={displayObject} />
            </div>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-full p-4 space-y-4">
      <div>
        <h3 className="text-lg font-semibold leading-none mb-4">Statistik Objek Pertambangan</h3>
        <div className="grid grid-cols-1 gap-4">
          <StatsCard label="Kategori Objek Terbanyak" value={stats.mostCommonSubType} />
          <StatsCard label="Kecamatan Terbanyak" value={stats.mostCommonLocation} />
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 rounded-lg bg-muted/30">
          <MousePointerClick className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold">Tidak Ada Objek Terpilih</h3>
          <p className="text-sm text-muted-foreground">Arahkan kursor atau klik item dari tabel untuk melihat detailnya di sini.</p>
      </div>
      <Card className="flex-1 bg-muted/30 flex flex-col mt-4">
        <CardHeader>
          <CardTitle className="text-base">Distribusi Tipe Objek</CardTitle>
        </CardHeader>
        <CardContent className="flex-1">
          <RadarChartComponent />
        </CardContent>
      </Card>
      <div className="pt-0 mt-auto">
      </div>
    </div>
  );
}

    