'use client';

import React, { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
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
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useRouter } from 'next/navigation';
import { useFirebase } from '@/firebase';
import { useUser } from '@/hooks/use-user';
import { addDoc, collection, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { Calendar } from '@/components/ui/calendar';
import { getNormalizedUserInfo } from '@/lib/role-permissions';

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

interface LaporanPolisiFormProps {
    unit: 'Pidum' | 'PPA' | 'Eksus' | 'Tipidter' | 'Tipidkor';
    onSubmitSuccess?: () => void;
    showBackButton?: boolean;
}

export function LaporanPolisiForm({ unit, onSubmitSuccess, showBackButton = false }: LaporanPolisiFormProps) {
    const { toast } = useToast();
    const router = useRouter();
    const { firestore } = useFirebase();
    const { user } = useUser();
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const form = useForm<LaporanFormValues>({
      resolver: zodResolver(laporanSchema),
      defaultValues: {
        pelapor: { nama: '', status: undefined },
        terlapor: { nama: '' },
        status_perkara: 'Lidik',
        unit: unit,
        nomor_laporan: '',
        perkara: '',
        kronologi: '',
        pasal: '',
        keterangan_penyidik: '',
      },
    });

    useEffect(() => {
        if(unit) {
            form.setValue('unit', unit);
        }
    }, [unit, form]);
  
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
        const { role } = getNormalizedUserInfo(user);
        const isAdminOrPimpinan = role === 'admin' || role === 'pimpinan';
        
        // Cek duplikasi data
        const qLP = isAdminOrPimpinan 
            ? query(criminalCasesCollection, where('nomor_laporan', '==', data.nomor_laporan))
            : query(criminalCasesCollection, where('nomor_laporan', '==', data.nomor_laporan), where('unit', '==', unit));
        const lpSnapshot = await getDocs(qLP);
        
        const qPelapor = isAdminOrPimpinan
            ? query(criminalCasesCollection, where('pelapor.nama', '==', data.pelapor.nama))
            : query(criminalCasesCollection, where('pelapor.nama', '==', data.pelapor.nama), where('unit', '==', unit));
        const pelaporSnapshot = await getDocs(qPelapor);
        
        let isDuplicate = false;
        let reason = '';
        
        if (!lpSnapshot.empty) {
            isDuplicate = true;
            reason = `Nomor Laporan "${data.nomor_laporan}" sudah terdaftar di sistem.`;
        } else if (!pelaporSnapshot.empty) {
            for (const docSnapshot of pelaporSnapshot.docs) {
                const docData = docSnapshot.data();
                if (docData.terlapor?.nama === data.terlapor.nama) {
                    isDuplicate = true;
                    // Check if unit is available
                    const unitInfo = docData.unit ? ` oleh unit ${docData.unit}` : '';
                    reason = `Sudah ada laporan dengan Pelapor "${data.pelapor.nama}" dan Terlapor "${data.terlapor.nama}"${unitInfo}.`;
                    break;
                }
            }
        }
        
        if (isDuplicate) {
             toast({
                variant: 'destructive',
                title: 'Indikasi Duplikasi Data',
                description: `Data ditolak: ${reason}`,
            });
            setIsSubmitting(false);
            return;
        }

        const payload = {
          ...data,
          createdAt: serverTimestamp(),
          statusUpdatedAt: serverTimestamp(),
          reportedBy: {
              uid: user.uid,
              name: user.name,
              nrp: user.nrp,
              pangkat: user.pangkat,
              unit: user.unit,
          },
        };

        await addDoc(criminalCasesCollection, payload);
        toast({
          title: 'Data Tersimpan',
          description: `Laporan perkara "${data.nomor_laporan}" berhasil ditambahkan.`,
        });
        
        form.reset({
            pelapor: { nama: '', status: undefined },
            terlapor: { nama: '' },
            status_perkara: 'Lidik',
            unit: unit,
            nomor_laporan: '',
            perkara: '',
            kronologi: '',
            pasal: '',
            keterangan_penyidik: '',
            tanggal_laporan: undefined,
        });

        if (onSubmitSuccess) {
          onSubmitSuccess();
        }
      } catch (error: any) {
        console.error("Error adding document: ", error);
        toast({
            variant: "destructive",
            title: "Gagal Menyimpan",
            description: error.message || "Terjadi kesalahan saat menyimpan data.",
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  
    return (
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
                                    format(field.value, 'PPP', { locale: id })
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
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                  date > new Date() || date < new Date('1900-01-01')
                                }
                                initialFocus
                                locale={id}
                                captionLayout="dropdown"
                                fromYear={1990}
                                toYear={new Date().getFullYear()}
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
                {showBackButton ? (
                     <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
                    </Button>
                ) : (
                    <div /> 
                )}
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
    );
}
