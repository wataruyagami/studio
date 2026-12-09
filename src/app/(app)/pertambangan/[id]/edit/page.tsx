

'use client';

import { GOOGLE_MAPS_API_KEY } from '@/firebase/config';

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
import { ArrowLeft, Camera, Loader2, MapPin, Send, Upload, Crop, Pencil } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useRouter, useParams } from 'next/navigation';
import { useFirebase } from '@/firebase';
import { useUser } from '@/hooks/use-user';
import { collection, serverTimestamp, doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { getStorage, ref as storageRef, deleteObject } from 'firebase/storage';
import { uploadObjectPhotoWithFallback } from '@/lib/photo-upload';
import { fetchFormattedAddress } from '@/lib/reverse-geocode-client';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import Cropper, { Area } from 'react-easy-crop';
import { getCroppedImg } from '@/lib/cropImage';
import { Slider } from '@/components/ui/slider';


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
  legalStatus: z.enum(['Legal', 'Illegal', 'Belum diketahui']).optional(),
  luas_area: z.string().optional(),
});

type PertambanganFormValues = z.infer<typeof pertambanganSchema>;


export default function EditPertambanganPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams();
    const miningId = params.id as string;
    const { firestore } = useFirebase();
    const { user } = useUser();
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const videoRef = React.useRef<HTMLVideoElement>(null);
    const photoRef = React.useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [hasCameraPermission, setHasCameraPermission] = React.useState(false);
    const [isCameraOpen, setIsCameraOpen] = React.useState(false);
    const [capturedImage, setCapturedImage] = React.useState<string | null>(null);
    const [originalImage, setOriginalImage] = React.useState<string | null>(null);

    // Crop states
    const [isCropDialogOpen, setIsCropDialogOpen] = useState(false);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  
    const form = useForm<PertambanganFormValues>({
      resolver: zodResolver(pertambanganSchema),
      defaultValues: {
        nama_perusahaan: '',
        nama_pemilik: '',
        latitude: '',
        longitude: '',
        alamat: '',
        keterangan: '',
        legalStatus: 'Belum diketahui',
        luas_area: '',
      },
    });

    useEffect(() => {
        const fetchData = async () => {
            if (!firestore || !miningId) return;
            try {
                const docRef = doc(firestore, 'minings', miningId);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    form.reset({
                        nama_perusahaan: data.name || '',
                        nama_pemilik: data.owner || '',
                        latitude: data.latitude?.toString() || '',
                        longitude: data.longitude?.toString() || '',
                        alamat: data.location || '',
                        keterangan: data.description || '',
                        kategori: data.subType || '',
                        legalStatus: data.legalStatus || 'Belum diketahui',
                        luas_area: data.area ? data.area.toString() : '',
                    });
                    if (data.imageUrl) {
                        setCapturedImage(data.imageUrl); // Just to display it
                    }
                } else {
                    toast({
                        variant: 'destructive',
                        title: 'Tidak Ditemukan',
                        description: 'Data tidak ditemukan.',
                    });
                    router.push('/pertambangan');
                }
            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [firestore, miningId, form, router, toast]);

    const getAddressFromCoordinates = useCallback(async (lat: number, lng: number) => {
        try {
            const addr = await fetchFormattedAddress(lat, lng);
            if (addr) {
                form.setValue('alamat', addr);
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Gagal Mendapatkan Alamat',
                    description: 'Tidak dapat menemukan alamat untuk koordinat ini.',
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
        
        const handler = setTimeout(() => {
            if (!isNaN(lat) && !isNaN(lng)) {
                getAddressFromCoordinates(lat, lng);
            }
        }, 500);

        return () => {
            clearTimeout(handler);
        };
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
        // Gunakan ideal: environment agar otomatis fallback ke webcam standar (web mode) jika kamera belakang tidak ada
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error: any) {
        if (error.name === 'OverconstrainedError' || error.name === 'NotReadableError') {
          try {
             // Fallback ekstrim jika browser menolak facingMode sama sekali
             const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: true });
             setHasCameraPermission(true);
             if (videoRef.current) {
                 videoRef.current.srcObject = fallbackStream;
             }
             return;
          } catch (e) {
             console.error('Fallback error:', e);
          }
        }
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Kamera Tidak Tersedia',
          description:
            'Mohon izinkan akses kamera di browser Anda atau perangkat tidak memiliki kamera.',
        });
      }
    };
  
    const openCamera = () => {
      setCapturedImage(null);
      setOriginalImage(null);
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
          const imageDataUrl = photo.toDataURL('image/jpeg');
          setOriginalImage(imageDataUrl);
          setCapturedImage(imageDataUrl);
          closeCamera();
          // Automatically open crop dialog after capture
          setIsCropDialogOpen(true); 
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
                    setOriginalImage(result);
                    setCapturedImage(result);
                    setIsCropDialogOpen(true); // Automatically open crop dialog
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const showCroppedImage = useCallback(async () => {
        if (!originalImage || !croppedAreaPixels) return;
        try {
            const croppedImage = await getCroppedImg(originalImage, croppedAreaPixels);
            setCapturedImage(croppedImage);
            setIsCropDialogOpen(false);
        } catch (e) {
            console.error(e);
            toast({
                variant: 'destructive',
                title: 'Gagal Memotong Gambar',
                description: 'Terjadi kesalahan saat memproses gambar.',
            });
        }
    }, [originalImage, croppedAreaPixels, toast]);
  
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
      
      let imageUploaded = false;
      let imageStorageRef: any = null;
      try {
        let imageUrl = '';
        const storage = getStorage();

        // We are updating an existing document
        const existingMiningRef = doc(firestore, 'minings', miningId);
        
        if (capturedImage && !capturedImage.startsWith('http') && !capturedImage.startsWith('data:image/')) {
            const imagePath = `minings/${miningId}/photo.jpg`;
            const uploadRes = await uploadObjectPhotoWithFallback(imagePath, capturedImage);
            imageUrl = uploadRes.imageUrl;
            if (uploadRes.storedInStorage && uploadRes.storageRefPath) {
              imageStorageRef = storageRef(storage, uploadRes.storageRefPath);
              imageUploaded = true;
            }
        } else if (capturedImage && capturedImage.startsWith('data:image/')) {
            const imagePath = `minings/${miningId}/photo.jpg`;
            const uploadRes = await uploadObjectPhotoWithFallback(imagePath, capturedImage);
            imageUrl = uploadRes.imageUrl;
            if (uploadRes.storedInStorage && uploadRes.storageRefPath) {
              imageStorageRef = storageRef(storage, uploadRes.storageRefPath);
              imageUploaded = true;
            }
        } else if (capturedImage && capturedImage.startsWith('http')) {
            imageUrl = capturedImage; // Retain existing image
        }

        const payload = {
            name: data.nama_perusahaan,
            owner: data.nama_pemilik,
            subType: data.kategori,
            latitude: Number(data.latitude) || null,
            longitude: Number(data.longitude) || null,
            location: data.alamat,
            description: data.keterangan,
            legalStatus: data.legalStatus || 'Belum diketahui',
            area: Number(data.luas_area) || 0,
            ...(imageUrl ? { imageUrl: imageUrl } : {}), // Update URL if it exists
        };

        await updateDoc(existingMiningRef, payload);

        toast({
          title: 'Data Tersimpan',
          description: `Objek pertambangan "${data.nama_perusahaan}" berhasil diperbarui.`,
        });
        
        router.push('/pertambangan');

      } catch (error: any) {
        if (imageUploaded && imageStorageRef) {
            try {
                await deleteObject(imageStorageRef);
                console.log("Orphaned image deleted successfully.");
            } catch (deleteError) {
                console.error("Failed to delete orphaned image:", deleteError);
            }
        }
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
        toast({
          title: "Mencari Lokasi...",
          description: "Sedang mengambil data GPS/Lokasi terkini...",
        });
        
        const fetchLocation = (highAccuracy: boolean) => {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              const { latitude, longitude } = position.coords;
              form.setValue('latitude', latitude.toString());
              form.setValue('longitude', longitude.toString());
              toast({
                title: "Lokasi Ditemukan",
                description: "Koordinat telah diisi. Mengambil alamat...",
              });
            },
            (error) => {
              console.error("Error getting location:", error);
              if (highAccuracy && (error.code === error.TIMEOUT || error.code === error.POSITION_UNAVAILABLE)) {
                 toast({
                    title: "Mencoba alternatif...",
                    description: "Pencarian akurasi tinggi gagal. Menggunakan metode alternatif.",
                 });
                 fetchLocation(false);
              } else {
                 toast({
                   variant: 'destructive',
                   title: "Gagal Mendapatkan Lokasi",
                   description: "Pastikan layanan lokasi aktif atau izinkan akses lokasi di browser.",
                 });
              }
            },
            { enableHighAccuracy: highAccuracy, maximumAge: 0, timeout: 15000 }
          );
        };

        fetchLocation(true);
      } else {
         toast({
          variant: 'destructive',
          title: "Geolocation Tidak Didukung",
          description: "Browser Anda tidak mendukung geolokasi.",
        });
      }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

  return (
    <>
    <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight font-headline">
          Edit Data Pertambangan
        </h2>
        <p className="text-muted-foreground">
          Perbarui informasi objek pertambangan.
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
                  <FormField
                    control={form.control}
                    name="legalStatus"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status Legalitas</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Pilih status legalitas" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Legal">Legal</SelectItem>
                            <SelectItem value="Illegal">Illegal</SelectItem>
                            <SelectItem value="Belum diketahui">Belum diketahui</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="luas_area"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Luas Area (Hektar)</FormLabel>
                        <FormControl>
                          <Input placeholder="cth: 10" type="number" step="any" {...field} />
                        </FormControl>
                        <FormDescription>Opsional, biarkan kosong jika tidak diketahui.</FormDescription>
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
                      ) : capturedImage ? (
                          <div className="relative aspect-video w-full rounded-md overflow-hidden border bg-muted group">
                              <img src={capturedImage} alt="Captured" className="object-cover w-full h-full" />
                              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button variant="outline" size="sm" onClick={() => setIsCropDialogOpen(true)}>
                                    <Crop className="mr-2 h-4 w-4" />
                                    Edit Foto
                                </Button>
                              </div>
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
              {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
    
    {isCropDialogOpen && originalImage && (
        <Dialog open={isCropDialogOpen} onOpenChange={setIsCropDialogOpen}>
            <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Sesuaikan Foto</DialogTitle>
                </DialogHeader>
                <div className="relative flex-1">
                    <Cropper
                        image={originalImage}
                        crop={crop}
                        zoom={zoom}
                        aspect={16 / 9}
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onCropComplete={onCropComplete}
                    />
                </div>
                <div className="flex items-center gap-4">
                    <span className="text-sm">Zoom</span>
                    <Slider
                        value={[zoom]}
                        min={1}
                        max={3}
                        step={0.1}
                        onValueChange={(value) => setZoom(value[0])}
                        className="flex-1"
                    />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsCropDialogOpen(false)}>Batal</Button>
                    <Button onClick={showCroppedImage}>Simpan Perubahan</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )}
    </>
  );
}
