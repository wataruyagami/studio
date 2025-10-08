
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, CalendarIcon, Loader2, Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect } from 'react';
import { useFirebase } from '@/firebase';
import { useUser } from '@/hooks/use-user';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { columns as simpleColumns } from './simple-columns';
import { DataTable } from '@/components/data-table/data-table';
import { useCollection, useMemoFirebase } from '@/firebase';
import type { CriminalCase } from '@/lib/types';
import { query, where, orderBy } from 'firebase/firestore';

const laporanSchema = z.object({
  tanggal_laporan: z.date({
    required_error: 'Tanggal laporan harus diisi.',
  }),
  jenis_laporan: z.enum(['LP', 'LAPDU', 'Lainnya'], { required_error: 'Jenis laporan harus dipilih' }),
  nomor_laporan: z.string().min(1, 'Nomor laporan harus diisi'),
  pelapor: z.object({
    nama: z.string().min(1, 'Nama pelapor harus diisi'),
    status: z.enum(
        ['Saksi', 'Korban', 'Saksi Korban', 'Terlapor', 'Lainnya'], 
        { required_error: 'Status pelapor harus dipilih' }
    ),
  }),
  terlapor: z.object({
    nama: z.string().min(1, 'Nama terlapor harus diisi'),
  }),
  perkara: z.string().min(1, 'Judul perkara harus diisi'),
  pasal: z.string().optional(),
  kronologi: z.string().min(1, 'Kronologi harus diisi'),
  status_perkara: z.enum(
    ['Lidik', 'Sidik', 'Henti Lidik', 'Henti Sidik', 'HAP 1', 'HAP 2', 'P21', 'Lainnya'],
    { required_error: 'Status perkara harus dipilih' }
  ),
  keterangan_penyidik: z.string().optional(),
  unit: z.enum(['Pidum', 'PPA', 'Eksus', 'Tipidter', 'Tipidkor']),
});

type LaporanFormValues = z.infer<typeof laporanSchema>;

function LaporanPerkaraStafPage() {
    const { toast } = useToast();
    const router = useRouter();
    const { firestore } = useFirebase();
    const { user } = useUser();
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const form = useForm<LaporanFormValues>({
      resolver: zodResolver(laporanSchema),
      defaultValues: {
        pelapor: {
            nama: '',
        },
        terlapor: {
            nama: ''
        },
        status_perkara: 'Lidik',
        unit: user?.unit,
      },
      values: {
        unit: user?.unit
      }
    });

    const criminalCasesQuery = useMemoFirebase(() => {
        if (!firestore || !user?.unit) return null;
        return query(
            collection(firestore, 'criminal_cases'), 
            where('unit', '==', user.unit),
            orderBy('createdAt', 'desc')
        );
    }, [firestore, user?.unit]);
    
    const { data: casesData, isLoading: isCasesLoading } = useCollection<CriminalCase>(criminalCasesQuery);
  
    async function onSubmit(data: LaporanFormValues) {
      setIsSubmitting(true);
      if (!user || !firestore) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Anda harus login untuk membuat laporan.',
        });
        setIsSubmitting(false);
        return;
      }
      
      try {
        const criminalCasesCollection = collection(firestore, 'criminal_cases');
        
        await addDoc(criminalCasesCollection, {
            ...data,
            createdAt: serverTimestamp(),
            reportedBy: {
                uid: user.uid,
                name: user.name,
                nrp: user.nrp,
                pangkat: user.pangkat,
            },
        });

        toast({
          title: 'Data Tersimpan',
          description: `Laporan perkara "${data.nomor_laporan}" berhasil ditambahkan.`,
        });
        
        form.reset();
      } catch (error) {
        console.error("Error adding document: ", error);
        let description = "Terjadi kesalahan saat menyimpan data.";
        if (error instanceof FirebaseError) {
          description = error.message;
        }
        toast({
          variant: "destructive",
          title: "Gagal Menyimpan",
          description: description,
        });
      } finally {
        setIsSubmitting(false);
      }
    }
    
  return (
    <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight font-headline">
          Halo, {user?.pangkat} {user?.name} dari Unit {user?.unit}
        </h2>
        <p className="text-muted-foreground">
          Silakan isi formulir di bawah untuk membuat laporan perkara baru.
        </p>
      </div>

      <div className="grid grid-cols-10 gap-6 flex-1">
        <div className="col-span-7">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden h-full">
              <ScrollArea className="flex-1 pr-4">
                <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Informasi Dasar Laporan</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <FormField
                            control={form.control}
                            name="nomor_laporan"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nomor Laporan</FormLabel>
                                <FormControl>
                                <Input placeholder="LP/B/..." {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="jenis_laporan"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Jenis Laporan</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                    <SelectValue placeholder="Pilih jenis laporan" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {['LP', 'LAPDU', 'Lainnya'].map((cat) => (
                                    <SelectItem key={cat} value={cat}>
                                        {cat}
                                    </SelectItem>
                                    ))}
                                </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="tanggal_laporan"
                            render={({ field }) => (
                            <FormItem className="flex flex-col pt-2">
                                <FormLabel>Tanggal Laporan</FormLabel>
                                <Popover>
                                <PopoverTrigger asChild>
                                    <FormControl>
                                    <Button
                                        variant={'outline'}
                                        className={cn(
                                        'w-full pl-3 text-left font-normal',
                                        !field.value && 'text-muted-foreground'
                                        )}
                                    >
                                        {field.value ? (
                                        format(field.value, 'PPP')
                                        ) : (
                                        <span>Pilih tanggal</span>
                                        )}
                                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                    </Button>
                                    </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                    mode="single"
                                    captionLayout="dropdown-nav"
                                    fromYear={1990}
                                    toYear={new Date().getFullYear()}
                                    selected={field.value}
                                    onSelect={field.onChange}
                                    disabled={(date) =>
                                        date > new Date() || date < new Date('1900-01-01')
                                    }
                                    initialFocus
                                    />
                                </PopoverContent>
                                </Popover>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                    </CardContent>
                </Card>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Pihak Terlibat</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="pelapor.nama"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Nama Pelapor</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Nama lengkap pelapor" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="pelapor.status"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Status Pelapor</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih status pelapor" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {['Saksi', 'Korban', 'Saksi Korban', 'Terlapor', 'Lainnya'].map(s => (
                                                <SelectItem key={s} value={s}>{s}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="terlapor.nama"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Nama Terlapor</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Nama lengkap terlapor" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Detail Perkara</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                              <FormField
                                control={form.control}
                                name="perkara"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Judul Perkara</FormLabel>
                                    <FormControl>
                                        <Input placeholder="cth: Penambangan Ilegal" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="pasal"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Pasal yang Dilanggar (Opsional)</FormLabel>
                                    <FormControl>
                                        <Input placeholder="cth: Pasal 158 UU Minerba" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="status_perkara"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Status Perkara</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih status perkara saat ini" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {['Lidik', 'Sidik', 'Henti Lidik', 'Henti Sidik', 'HAP 1', 'HAP 2', 'P21', 'Lainnya'].map(s => (
                                                <SelectItem key={s} value={s}>{s}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="unit"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Unit</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value} disabled>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Unit investigasi" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {['Pidum', 'PPA', 'Eksus', 'Tipidter', 'Tipidkor'].map(u => (
                                                <SelectItem key={u} value={u}>{u}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>
                </div>
                <FormField
                    control={form.control}
                    name="kronologi"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Kronologi Kejadian</FormLabel>
                        <FormControl>
                        <Textarea
                            placeholder="Jelaskan urutan kejadian secara detail..."
                            className="min-h-[120px]"
                            {...field}
                        />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="keterangan_penyidik"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Keterangan Penyidik (Opsional)</FormLabel>
                        <FormControl>
                        <Textarea
                            placeholder="Catatan atau temuan awal dari penyidik..."
                            {...field}
                        />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                </div>
              </ScrollArea>
              <div className="flex justify-end items-center pt-4 border-t">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-2 h-4 w-4" />
                  )}
                  {isSubmitting ? 'Mengirim...' : 'Kirim Laporan'}
                </Button>
              </div>
            </form>
          </Form>
        </div>
        <div className="col-span-3">
          <Card className="h-full">
            <CardHeader>
                <CardTitle className="text-base">Laporan Masuk - Unit {user?.unit}</CardTitle>
            </CardHeader>
            <CardContent>
                <DataTable
                    columns={simpleColumns}
                    data={casesData || []}
                    isLoading={isCasesLoading}
                    toolbarProps={{ filterColumnId: 'nomor_laporan' }}
                    showPagination={false}
                />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function LaporanPerkaraAdminPage() {
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();
    const unit = searchParams.get('unit') as 'Pidum' | 'PPA' | 'Eksus' | 'Tipidter' | 'Tipidkor' | null;

    const { firestore, user } = useFirebase();
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    useEffect(() => {
        if (!unit) {
            toast({
                variant: 'destructive',
                title: 'Unit Belum Dipilih',
                description: 'Anda akan diarahkan untuk memilih unit.',
            });
            router.replace('/laporan-polisi/select-unit');
        }
    }, [unit, router, toast]);

    const form = useForm<LaporanFormValues>({
      resolver: zodResolver(laporanSchema),
      defaultValues: {
        pelapor: { nama: '' },
        terlapor: { nama: '' },
        status_perkara: 'Lidik',
        unit: unit || undefined,
      },
      values: {
        unit: unit || undefined
      }
    });
  
    async function onSubmit(data: LaporanFormValues) {
      setIsSubmitting(true);
      if (!user || !firestore) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Anda harus login untuk membuat laporan.',
        });
        setIsSubmitting(false);
        return;
      }
      
      try {
        const criminalCasesCollection = collection(firestore, 'criminal_cases');
        
        await addDoc(criminalCasesCollection, {
            ...data,
            createdAt: serverTimestamp(),
            reportedBy: {
                uid: user.uid,
                name: user.name,
                nrp: user.nrp,
                pangkat: user.pangkat,
            },
        });

        toast({
          title: 'Data Tersimpan',
          description: `Laporan perkara "${data.nomor_laporan}" berhasil ditambahkan.`,
        });
        
        router.push('/laporan-polisi');
      } catch (error) {
        console.error("Error adding document: ", error);
        let description = "Terjadi kesalahan saat menyimpan data.";
        if (error instanceof FirebaseError) {
          description = error.message;
        }
        toast({
          variant: "destructive",
          title: "Gagal Menyimpan",
          description: description,
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  
    if (!unit) {
        return (
            <div className="h-page flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
  
    return (
      <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">
            Tambah Laporan Perkara Baru untuk Unit {unit}
          </h2>
          <p className="text-muted-foreground">
            Isi formulir di bawah ini untuk membuat laporan perkara baru.
          </p>
        </div>
  
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1 pr-4">
            <div className="space-y-6">
                <Card>
                <CardHeader>
                    <CardTitle className="text-base">Informasi Dasar Laporan</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <FormField
                    control={form.control}
                    name="nomor_laporan"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Nomor Laporan</FormLabel>
                        <FormControl>
                            <Input placeholder="LP/B/..." {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="jenis_laporan"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Jenis Laporan</FormLabel>
                        <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                        >
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih jenis laporan" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {['LP', 'LAPDU', 'Lainnya'].map((cat) => (
                                <SelectItem key={cat} value={cat}>
                                {cat}
                                </SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="tanggal_laporan"
                    render={({ field }) => (
                        <FormItem className="flex flex-col pt-2">
                        <FormLabel>Tanggal Laporan</FormLabel>
                        <Popover>
                            <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                variant={'outline'}
                                className={cn(
                                    'w-full pl-3 text-left font-normal',
                                    !field.value && 'text-muted-foreground'
                                )}
                                >
                                {field.value ? (
                                    format(field.value, 'PPP')
                                ) : (
                                    <span>Pilih tanggal</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                captionLayout="dropdown-nav"
                                fromYear={1990}
                                toYear={new Date().getFullYear()}
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                date > new Date() || date < new Date('1900-01-01')
                                }
                                initialFocus
                            />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </CardContent>
                </Card>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Pihak Terlibat</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="pelapor.nama"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Nama Pelapor</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Nama lengkap pelapor" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="pelapor.status"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Status Pelapor</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih status pelapor" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {['Saksi', 'Korban', 'Saksi Korban', 'Terlapor', 'Lainnya'].map(s => (
                                                <SelectItem key={s} value={s}>{s}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="terlapor.nama"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Nama Terlapor</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Nama lengkap terlapor" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Detail Perkara</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="perkara"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Judul Perkara</FormLabel>
                                    <FormControl>
                                        <Input placeholder="cth: Penambangan Ilegal" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="pasal"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Pasal yang Dilanggar (Opsional)</FormLabel>
                                    <FormControl>
                                        <Input placeholder="cth: Pasal 158 UU Minerba" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="status_perkara"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Status Perkara</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih status perkara saat ini" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {['Lidik', 'Sidik', 'Henti Lidik', 'Henti Sidik', 'HAP 1', 'HAP 2', 'P21', 'Lainnya'].map(s => (
                                                <SelectItem key={s} value={s}>{s}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="unit"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Unit</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value} disabled>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Unit investigasi" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {['Pidum', 'PPA', 'Eksus', 'Tipidter', 'Tipidkor'].map(u => (
                                                <SelectItem key={u} value={u}>{u}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>
                </div>
                
                <FormField
                control={form.control}
                name="kronologi"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Kronologi Kejadian</FormLabel>
                    <FormControl>
                        <Textarea
                        placeholder="Jelaskan urutan kejadian secara detail..."
                        className="min-h-[120px]"
                        {...field}
                        />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />

                <FormField
                control={form.control}
                name="keterangan_penyidik"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Keterangan Penyidik (Opsional)</FormLabel>
                    <FormControl>
                        <Textarea
                        placeholder="Catatan atau temuan awal dari penyidik..."
                        {...field}
                        />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>
            </ScrollArea>
            <div className="flex justify-between items-center pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
            </Button>
            <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                <Send className="mr-2 h-4 w-4" />
                )}
                {isSubmitting ? 'Mengirim...' : 'Kirim Laporan'}
            </Button>
            </div>
          </form>
        </Form>
      </div>
    );
}

export default function NewLaporanPolisiPage() {
    const { user, isUserLoading } = useUser();

    if (isUserLoading) {
        return (
            <div className="h-page flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        )
    }

    // Role-based routing
    if (user?.role === 'Staf') {
        return <LaporanPerkaraStafPage />;
    }
    
    return <LaporanPerkaraAdminPage />;
}

    
