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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter, useParams } from 'next/navigation';
import React from 'react';
import { useFirebase } from '@/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { useState, useEffect } from 'react';

const editUserSchema = z.object({
  name: z.string().min(1, 'Nama lengkap harus diisi'),
  email: z.string().email('Alamat email tidak valid'),
  nrp: z.string().regex(/^[0-9]{8}$/, 'NRP wajib berjumlah 8 angka'),
  pangkat: z.string().min(1, 'Pangkat harus diisi'),
  unit: z.enum(['Pidum', 'PPA', 'Eksus', 'Tipidter', 'Tipidkor']).optional(),
  satuan: z.string().optional(),
  role: z.enum(['Pimpinan', 'Kanit', 'Staf', 'Lapangan', 'Admin']),
  subRole: z.enum(['Kapolres', 'Wakapolres', 'Kabag Ops', 'Kasat']).optional(),
}).superRefine((data, ctx) => {
    if (data.role === 'Pimpinan' && !data.subRole) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Sub Role harus dipilih untuk Pimpinan",
            path: ['subRole'],
        });
    }
    if (['Kanit', 'Staf'].includes(data.role) && !data.unit) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Unit harus dipilih",
            path: ['unit'],
        });
    }
    if (data.role === 'Lapangan' && (!data.satuan || data.satuan.trim() === '')) {
         ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Satuan fungsi harus diisi",
            path: ['satuan'],
        });
    }
});

type EditUserFormValues = z.infer<typeof editUserSchema>;

const CANONICAL_ROLES: Record<string, EditUserFormValues['role']> = {
  pimpinan: 'Pimpinan',
  kanit: 'Kanit',
  staf: 'Staf',
  lapangan: 'Lapangan',
  admin: 'Admin',
};

const CANONICAL_SUBROLES: Record<string, NonNullable<EditUserFormValues['subRole']>> = {
  kapolres: 'Kapolres',
  wakapolres: 'Wakapolres',
  'kabag ops': 'Kabag Ops',
  kabagops: 'Kabag Ops',
  kasat: 'Kasat',
};

export default function EditUserPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams();
    const userId = params.id as string;
    const { firestore } = useFirebase();
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(true);

    const form = useForm<EditUserFormValues>({
      resolver: zodResolver(editUserSchema),
      defaultValues: {
        name: '',
        email: '',
        nrp: '',
        pangkat: '',
        role: 'Lapangan',
        unit: undefined,
        satuan: '',
        subRole: undefined
      }
    });

    const watchedRole = form.watch('role');

    useEffect(() => {
        const fetchUser = async () => {
            if (!firestore || !userId) return;
            try {
                const docRef = doc(firestore, 'users', userId);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    const rawRoleKey = (data.role || '').trim().toLowerCase();
                    const canonicalRole = CANONICAL_ROLES[rawRoleKey] || data.role || 'Lapangan';

                    const rawSubRoleKey = (data.subRole || '').trim().toLowerCase();
                    const canonicalSubRole = CANONICAL_SUBROLES[rawSubRoleKey] || data.subRole || undefined;

                    form.reset({
                        name: data.name || '',
                        email: data.email || '',
                        nrp: data.nrp || '',
                        pangkat: data.pangkat || '',
                        role: canonicalRole,
                        unit: data.unit || undefined,
                        satuan: data.satuan || '',
                        subRole: canonicalSubRole,
                    });
                } else {
                    toast({
                        variant: 'destructive',
                        title: 'Tidak Ditemukan',
                        description: 'Pengguna tidak ditemukan.',
                    });
                    router.push('/users');
                }
            } catch (error) {
                console.error("Error fetching user: ", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchUser();
    }, [firestore, userId, form, router, toast]);

    useEffect(() => {
        // Only clear dependent fields if they aren't meant to be set for the role,
        // but since this is an edit page and data is fetched, we shouldn't wipe it
        // unless the user manually changes the role.
        // It's tricky to handle in edit. We'll rely on onSubmit payload formatting.
    }, [watchedRole]);
  
    async function onSubmit(data: EditUserFormValues) {
        setIsSubmitting(true);
        if (!firestore) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Layanan Firebase tidak tersedia.',
            });
            setIsSubmitting(false);
            return;
        }

        try {
            const userDocRef = doc(firestore, 'users', userId);
            const payload = {
                name: data.name,
                nrp: data.nrp,
                pangkat: data.pangkat,
                unit: ['Kanit', 'Staf'].includes(data.role) ? data.unit : null,
                satuan: data.role === 'Lapangan' ? data.satuan : null,
                role: data.role,
                subRole: data.role === 'Pimpinan' ? data.subRole : null,
            };

            await updateDoc(userDocRef, payload);
            toast({
                title: 'Pengguna Diperbarui',
                description: `Akun untuk ${data.name} berhasil diperbarui.`,
            });
            router.push('/users');

        } catch (error: any) {
            console.error("Error updating user: ", error);
            toast({
                variant: "destructive",
                title: "Gagal Memperbarui Pengguna",
                description: error.message || "Terjadi kesalahan.",
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

  return (
    <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight font-headline">
          Edit Pengguna
        </h2>
        <p className="text-muted-foreground">
          Perbarui informasi akun pengguna.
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
                                <Input type="email" placeholder="contoh@email.com" {...field} disabled />
                                </FormControl>
                                <FormDescription>Email tidak dapat diubah.</FormDescription>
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
                                    {['Pimpinan', 'Kanit', 'Staf', 'Lapangan', 'Admin'].map(r => (
                                        <SelectItem key={r} value={r}>{r}</SelectItem>
                                    ))}
                                </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                        
                        <FormField
                            control={form.control}
                            name="subRole"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Sub Role</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value ?? ''} disabled={watchedRole !== 'Pimpinan'}>
                                <FormControl>
                                    <SelectTrigger>
                                    <SelectValue placeholder="Pilih sub role" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {['Kapolres', 'Wakapolres', 'Kabag Ops', 'Kasat'].map(r => (
                                        <SelectItem key={r} value={r}>{r}</SelectItem>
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
                                <Select onValueChange={field.onChange} value={field.value ?? ''} disabled={!['Kanit', 'Staf'].includes(watchedRole)}>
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
                        {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </Button>
                    </div>
                </form>
            </Form>
        </CardContent>
      </Card>
    </div>
  );
}
