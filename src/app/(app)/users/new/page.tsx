
'use client';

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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Save, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import React from 'react';
import { useFirebase } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';

const userSchema = z.object({
  name: z.string().min(1, 'Nama lengkap harus diisi'),
  email: z.string().email('Alamat email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  nrp: z.string().regex(/^[0-9]{8}$/, 'NRP wajib berjumlah 8 angka'),
  pangkat: z.string().min(1, 'Pangkat harus diisi'),
  unit: z.enum(['Pidum', 'PPA', 'Eksus', 'Tipidter', 'Tipidkor']).optional(),
  satuan: z.string().optional(),
  role: z.enum(['Pimpinan', 'Kanit', 'Staf', 'Lapangan']),
  subRole: z.enum(['Kapolres', 'Wakapolres', 'Kasat']).optional(),
}).refine(data => {
    if (data.role === 'Pimpinan' && !data.subRole) {
        return false;
    }
    return true;
}, {
    message: "Sub Role harus dipilih untuk Pimpinan",
    path: ['subRole'],
}).refine(data => {
    if (['Kanit', 'Staf'].includes(data.role) && !data.unit) {
        return false;
    }
    return true;
}, {
    message: "Unit harus dipilih",
    path: ['unit'],
}).refine(data => {
    if (data.role === 'Lapangan' && (!data.satuan || data.satuan.trim() === '')) {
        return false;
    }
    return true;
}, {
    message: "Satuan fungsi harus diisi",
    path: ['satuan'],
});

type UserFormValues = z.infer<typeof userSchema>;

export default function NewUserPage() {
    const { toast } = useToast();
    const router = useRouter();
    const { auth, firestore } = useFirebase();
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const form = useForm<UserFormValues>({
      resolver: zodResolver(userSchema),
      defaultValues: {
        role: 'Lapangan',
        unit: undefined,
        satuan: '',
        subRole: undefined
      }
    });

    const watchedRole = form.watch('role');

    useEffect(() => {
        if (watchedRole === 'Pimpinan') {
            form.setValue('unit', undefined);
            form.setValue('satuan', '');
        } else if (watchedRole === 'Lapangan') {
            form.setValue('unit', undefined);
            form.setValue('subRole', undefined);
        } else { // Kanit, Staf
            form.setValue('subRole', undefined);
            form.setValue('satuan', '');
        }
    }, [watchedRole, form]);
  
    async function onSubmit(data: UserFormValues) {
      setIsSubmitting(true);
      if (!auth || !firestore) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Layanan Firebase tidak tersedia.',
        });
        setIsSubmitting(false);
        return;
      }
      
      try {
        // Create user in Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
        const user = userCredential.user;

        // Create user profile in Firestore
        const userDocRef = doc(firestore, 'users', user.uid);
        await setDoc(userDocRef, {
          uid: user.uid,
          name: data.name,
          email: data.email,
          nrp: data.nrp,
          pangkat: data.pangkat,
          unit: data.role === 'Pimpinan' || data.role === 'Lapangan' ? null : data.unit,
          satuan: data.role === 'Lapangan' ? data.satuan : null,
          role: data.role,
          subRole: data.role === 'Pimpinan' ? data.subRole : null,
          createdAt: serverTimestamp(),
        });

        toast({
          title: 'Pengguna Dibuat',
          description: `Akun untuk ${data.name} berhasil dibuat.`,
        });
        
        router.push('/users');

      } catch (error) {
        console.error("Error creating user: ", error);
        let description = "Terjadi kesalahan saat membuat pengguna.";
        if (error instanceof FirebaseError) {
          if (error.code === 'auth/email-already-in-use') {
            description = "Alamat email ini sudah digunakan oleh akun lain.";
          } else {
            description = error.message;
          }
        }
        toast({
          variant: "destructive",
          title: "Gagal Membuat Pengguna",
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
          Tambah Pengguna Baru
        </h2>
        <p className="text-muted-foreground">
          Isi formulir di bawah untuk membuat akun pengguna baru.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nama Lengkap</FormLabel>
                                <FormControl>
                                <Input placeholder="Masukkan nama lengkap" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Alamat Email</FormLabel>
                                <FormControl>
                                <Input type="email" placeholder="contoh@email.com" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="password"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Password</FormLabel>
                                <div className="relative">
                                <FormControl>
                                <Input type={showPassword ? 'text' : 'password'} placeholder="Minimal 8 karakter" {...field} />
                                </FormControl>
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3">
                                    {showPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                                </button>
                                </div>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="nrp"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>NRP</FormLabel>
                                <FormControl>
                                <Input placeholder="Masukkan 8 digit NRP" {...field} maxLength={8} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="pangkat"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Pangkat</FormLabel>
                                <FormControl>
                                <Input placeholder="Masukkan pangkat" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                         <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="role"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Role</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                        <SelectValue placeholder="Pilih peran pengguna" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {['Pimpinan', 'Kanit', 'Staf', 'Lapangan'].map(r => (
                                            <SelectItem key={r} value={r}>{r}</SelectItem>
                                        ))}
                                    </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <div className={cn("transition-opacity duration-300", watchedRole === 'Pimpinan' ? 'opacity-100' : 'opacity-0 pointer-events-none')}>
                                <FormField
                                    control={form.control}
                                    name="subRole"
                                    render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Sub Role</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value} disabled={watchedRole !== 'Pimpinan'}>
                                        <FormControl>
                                            <SelectTrigger>
                                            <SelectValue placeholder="Pilih sub role" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {['Kapolres', 'Wakapolres', 'Kasat'].map(r => (
                                                <SelectItem key={r} value={r}>{r}</SelectItem>
                                            ))}
                                        </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                    )}
                                />
                            </div>
                        </div>
                         <FormField
                            control={form.control}
                            name="unit"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Unit</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={watchedRole === 'Pimpinan' || watchedRole === 'Lapangan'}>
                                <FormControl>
                                    <SelectTrigger>
                                    <SelectValue placeholder="Pilih unit" />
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
                        <div className={cn("transition-opacity duration-300", watchedRole === 'Lapangan' ? 'opacity-100' : 'opacity-0 pointer-events-none')}>
                             <FormField
                                control={form.control}
                                name="satuan"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Satuan Fungsi</FormLabel>
                                    <FormControl>
                                    <Input placeholder="cth: Satreskrim Polres Kukar" {...field} disabled={watchedRole !== 'Lapangan'} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                        </div>

                    </div>
                    <div className="flex justify-between items-center pt-4 border-t">
                        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Save className="mr-2 h-4 w-4" />
                        )}
                        {isSubmitting ? 'Menyimpan...' : 'Simpan Pengguna'}
                        </Button>
                    </div>
                </form>
            </Form>
        </CardContent>
      </Card>
    </div>
  );
}

    