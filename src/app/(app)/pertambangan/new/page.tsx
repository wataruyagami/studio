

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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Camera, Loader2, MapPin, Send, Upload, Move, Crop } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useRouter } from 'next/navigation';
import { useFirebase } from '@/firebase';
import { useUser } from '@/hooks/use-user';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const pertambanganSchema = z.object({
  nama_perusahaan: z.string().min(1, 'Nama perusahaan harus diisi'),
  nama_pemilik: z.string().min(1, 'Nama pemilik harus diisi'),
  kategori: z.enum([
    'Jetty Resmi',
    'Jetty NR',
    'Workshop',
    'SPBU',
    'Pit Tambang Resmi',
    'Pit Tambang NR',
    'Stockpile Resmi',
    'Stockpile NR',
    'Pangkalan',
    'Lainnya',
  ]),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  alamat: z.string().optional(),
  keterangan: z.string().optional(),
});

type PertambanganFormValues = z.infer<typeof pertambanganSchema>;
type ImagePosition = 'object-center' | 'object-top' | 'object-bottom' | 'object-left' | 'object-right';


export default function NewPertambanganPage() {
    const { toast } = useToast();
    const router = useRouter();
    const { firestore } = useFirebase();
    const { user } = useUser();
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const videoRef = React.useRef<HTMLVideoElement>(null);
    const photoRef = React.useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [hasCameraPermission, setHasCameraPermission] = React.useState(false);
    const [isCameraOpen, setIsCameraOpen] = React.useState(false);
    const [capturedImage, setCapturedImage] = React.useState<string | null>(null);
    const [previewImage, setPreviewImage] = React.useState<string | null>(null);
    const [imagePosition, setImagePosition] = useState<ImagePosition>('object-center');
  
    const form = useForm<PertambanganFormValues>({
      resolver: zodResolver(pertambanganSchema),
      defaultValues: {
        nama_perusahaan: '',
        nama_pemilik: '',
        latitude: '',
        longitude: '',
        alamat: '',
        keterangan: '',
      },
    });

    const getAddressFromCoordinates = useCallback(async (lat: number, lng: number) => {
        try {
            const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
            if (!apiKey) {
                toast({
                    variant: 'destructive',
                    title: 'API Key Error',
                    description: 'Google Maps API Key tidak ditemukan.',
                });
                return;
            }
            const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`);
            const data = await response.json();
            if (data.status === 'OK' && data.results[0]) {
                form.setValue('alamat', data.results[0].formatted_address);
            } else {
                 toast({
                    variant: 'destructive',
                    title: 'Gagal Mendapatkan Alamat',
                    description: data.error_message || 'Tidak dapat menemukan alamat untuk koordinat ini.',
                });
            }
        } catch (error) {
            console.error('Error fetching address:', error);
            toast({
                variant: 'destructive',
                title: 'Gagal Mendapatkan Alamat',
                description: 'Terjadi kesalahan saat menghubungi layanan geocoding.',
            });
        }
    }, [form, toast]);

    const watchedLat = form.watch('latitude');
    const watchedLng = form.watch('longitude');

    useEffect(() => {
        const lat = parseFloat(watchedLat || '');
        const lng = parseFloat(watchedLng || '');
        
        if (!isNaN(lat) && !isNaN(lng)) {
            getAddressFromCoordinates(lat, lng);
        }
    }, [watchedLat, watchedLng, getAddressFromCoordinates]);
  
    const getCameraPermission = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Kamera tidak didukung di browser ini.',
        });
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Akses Kamera Ditolak',
          description:
            'Mohon izinkan akses kamera di pengaturan browser Anda.',
        });
      }
    };
  
    const openCamera = () => {
      setCapturedImage(null);
      setPreviewImage(null);
      setIsCameraOpen(true);
      getCameraPermission();
    };

    const closeCamera = () => {
      setIsCameraOpen(false);
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    }
  
    const handleCapture = () => {
      const video = videoRef.current;
      const photo = photoRef.current;
      if (video && photo) {
        const context = photo.getContext('2d');
        if (context) {
          photo.width = video.videoWidth;
          photo.height = video.videoHeight;
          context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
          setPreviewImage(photo.toDataURL('image/jpeg'));
          closeCamera();
        }
      }
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const result = e.target?.result;
                if (typeof result === 'string') {
                    setCapturedImage(result);
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleSaveImage = () => {
        if (previewImage) {
            setCapturedImage(previewImage);
            setPreviewImage(null);
        }
    }

    const handleRetake = () => {
        setPreviewImage(null);
        openCamera();
    }
  
    async function onSubmit(data: PertambanganFormValues) {
      setIsSubmitting(true);
      if (!user || !firestore) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Anda harus login untuk mengirim data.',
        });
        setIsSubmitting(false);
        return;
      }
      
      try {
        const miningsCollection = collection(firestore, 'minings');
        const payload = {
            type: 'Pertambangan',
            name: data.nama_perusahaan,
            owner: data.nama_pemilik,
            subType: data.kategori,
            latitude: Number(data.latitude) || null,
            longitude: Number(data.longitude) || null,
            location: data.alamat,
            description: data.keterangan,
            imageUrl: capturedImage,
            createdAt: serverTimestamp(),
            submittedBy: {
                uid: user.uid,
                name: user.name,
                nrp: user.nrp,
                pangkat: user.pangkat,
                unit: user.satuan || user.unit,
            },
        };

        await addDoc(miningsCollection, payload);
        toast({
          title: 'Data Tersimpan',
          description: `Objek pertambangan "${data.nama_perusahaan}" berhasil ditambahkan.`,
        });
        
        form.reset();
        setCapturedImage(null);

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
    };
    
    const getCurrentLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            form.setValue('latitude', latitude.toString());
            form.setValue('longitude', longitude.toString());
            toast({
              title: "Lokasi Ditemukan",
              description: "Koordinat telah diisi. Mengambil alamat...",
            });
            // Alamat akan diambil oleh useEffect
          },
          (error) => {
            console.error("Error getting location:", error);
            toast({
              variant: 'destructive',
              title: "Gagal Mendapatkan Lokasi",
              description: "Pastikan layanan lokasi aktif.",
            });
          }
        );
      } else {
         toast({
          variant: 'destructive',
          title: "Geolocation Tidak Didukung",
          description: "Browser Anda tidak mendukung geolokasi.",
        });
      }
    };
    
    const ImagePositionControls = () => (
      <TooltipProvider delayDuration={200}>
        <div className="absolute top-2 left-2 z-10 flex items-center gap-1 rounded-full bg-black/50 p-1">
          {([
            { pos: 'object-left', label: 'Geser Kiri' },
            { pos: 'object-center', label: 'Tengah' },
            { pos: 'object-right', label: 'Geser Kanan' },
            { pos: 'object-top', label: 'Geser Atas' },
            { pos: 'object-bottom', label: 'Geser Bawah' },
          ] as { pos: ImagePosition; label: string }[]).map(({ pos, label }) => (
            <Tooltip key={pos}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-6 w-6 rounded-full text-white hover:bg-white/20 hover:text-white",
                    imagePosition === pos && 'bg-white/30'
                  )}
                  onClick={() => setImagePosition(pos)}
                >
                  <Move className="h-3 w-3" />
                  <span className="sr-only">{label}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                <p>{label}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </TooltipProvider>
    );

  return (
    <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight font-headline">
          Tambah Objek Pertambangan
        </h2>
        <p className="text-muted-foreground">
          Isi formulir di bawah ini untuk menambahkan data objek pertambangan
          baru.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="nama_perusahaan"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nama Perusahaan/Entitas</FormLabel>
                        <FormControl>
                          <Input placeholder="cth: PT. ABC" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="nama_pemilik"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nama Pemilik</FormLabel>
                        <FormControl>
                          <Input placeholder="cth: John Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="kategori"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Kategori Objek</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Pilih kategori objek pertambangan" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {[
                              'Jetty Resmi', 'Jetty NR', 'Workshop', 'SPBU',
                              'Pit Tambang Resmi', 'Pit Tambang NR',
                              'Stockpile Resmi', 'Stockpile NR', 'Pangkalan', 'Lainnya'
                            ].map((cat) => (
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
                   <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Informasi Lokasi</CardTitle>
                      <CardDescription>
                        Isi manual atau dapatkan lokasi saat ini.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="latitude"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Latitude</FormLabel>
                              <FormControl>
                                <Input placeholder="-0.5021" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="flex items-end gap-2">
                          <FormField
                              control={form.control}
                              name="longitude"
                              render={({ field }) => (
                                  <FormItem className="flex-1">
                                  <FormLabel>Longitude</FormLabel>
                                  <FormControl>
                                      <Input placeholder="117.1534" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                  </FormItem>
                              )}
                          />
                          <Button type="button" variant="outline" size="sm" onClick={getCurrentLocation} className="h-10">
                              <MapPin className="mr-2 h-4 w-4" /> Ambil
                          </Button>
                        </div>
                      </div>
                      <div className="mt-4">
                        <FormField
                          control={form.control}
                          name="alamat"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Alamat (Otomatis)</FormLabel>
                              <FormControl>
                                <Textarea placeholder="Alamat akan terisi setelah koordinat didapatkan..." {...field} readOnly className="h-24"/>
                              </FormControl>
                              <FormDescription>
                                Alamat diekstrak secara otomatis dari data geopoint.
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>
                <div className="space-y-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Foto Objek</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileChange} 
                        className="hidden" 
                        accept="image/*"
                      />
                      {isCameraOpen ? (
                        <div>
                          <video ref={videoRef} className="w-full aspect-video rounded-md bg-muted" autoPlay muted />
                          <div className="mt-2 flex gap-2">
                            <Button onClick={handleCapture} className="w-full">Ambil Gambar</Button>
                            <Button variant="outline" onClick={closeCamera} className="w-full">Batal</Button>
                          </div>
                        </div>
                      ) : previewImage ? (
                        <div className="relative">
                          <ImagePositionControls />
                           <div className="aspect-video w-full rounded-md overflow-hidden border bg-muted">
                              <img src={previewImage} alt="Preview" className={cn("object-cover w-full h-full", imagePosition)} />
                           </div>
                           <div className="mt-2 flex gap-2">
                            <Button onClick={handleSaveImage} className="w-full">Simpan</Button>
                            <Button variant="outline" onClick={handleRetake} className="w-full">Ulangi</Button>
                          </div>
                        </div>
                      ) : capturedImage ? (
                          <div className="relative aspect-video w-full rounded-md overflow-hidden border bg-muted">
                              <ImagePositionControls />
                              <img src={capturedImage} alt="Captured" className={cn("object-cover w-full h-full", imagePosition)} />
                              <Button variant="outline" size="sm" onClick={() => setCapturedImage(null)} className="absolute top-2 right-2 z-10">Hapus</Button>
                          </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center space-y-2 p-4 bg-muted/50 rounded-md aspect-video">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={openCamera}
                          >
                            <Camera className="mr-2 h-4 w-4" /> Buka Kamera
                          </Button>
                          <span className="text-xs text-muted-foreground">atau</span>
                          <Button type="button" variant="outline" onClick={handleUploadClick}>
                            <Upload className="mr-2 h-4 w-4" />
                            Unggah File
                          </Button>
                        </div>
                      )}
                      <canvas ref={photoRef} style={{ display: 'none' }} />
                    </CardContent>
                  </Card>
                </div>
              </div>

              <FormField
                control={form.control}
                name="keterangan"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Keterangan Tambahan</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Masukkan detail atau catatan lain yang relevan..."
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

