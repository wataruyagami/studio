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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter, useParams } from 'next/navigation';
import React, { useEffect } from 'react';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { updateDoc, doc } from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import type { User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

const editUserSchema = z.object({
  name: z.string().min(1, 'Nama lengkap harus diisi'),
  pangkat: z.string().min(1, 'Pangkat harus diisi'),
  unit: z.enum(['Pidum', 'PPA', 'Eksus', 'Tipidter', 'Tipidkor']),
  role: z.enum(['Admin', 'Pimpinan', 'Kanit', 'Staf', 'Lapangan']),
});

type EditUserFormValues = z.infer<typeof editUserSchema>;

export default function EditUserPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams();
    const userId = params.userId as string;

    const { firestore } = useFirebase();
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !userId) return null;
        return doc(firestore, 'users', userId);
    }, [firestore, userId]);
    
    const { data: userData, isLoading: isUserLoading } = useDoc<User>(userDocRef);

    const form = useForm<EditUserFormValues>({
      resolver: zodResolver(editUserSchema),
    });

    useEffect(() => {
        if (userData) {
            form.reset({
                name: userData.name,
                pangkat: userData.pangkat,
                unit: userData.unit,
                role: userData.role,
            });
        }
    }, [userData, form]);
  
    async function onSubmit(data: EditUserFormValues) {
      setIsSubmitting(true);
      if (!firestore || !userId) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Layanan Firebase tidak tersedia.',
        });
        setIsSubmitting(false);
        return;
      }
      
      try {
        const userDocToUpdate = doc(firestore, 'users', userId);
        await updateDoc(userDocToUpdate, {
            name: data.name,
            pangkat: data.pangkat,
            unit: data.unit,
            role: data.role,
        });

        toast({
          title: 'Pengguna Diperbarui',
          description: `Data untuk ${data.name} berhasil diperbarui.`,
        });
        
        router.push('/users');

      } catch (error) {
        console.error("Error updating user: ", error);
        let description = "Terjadi kesalahan saat memperbarui pengguna.";
        if (error instanceof FirebaseError) {
            description = error.message;
        }
        toast({
          variant: "destructive",
          title: "Gagal Memperbarui",
          description: description,
        });
      } finally {
        setIsSubmitting(false);
      }
    }

    if (isUserLoading || !userData) {
        return (
            <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
                <div>
                    <Skeleton className="h-8 w-1/3 mb-2" />
                    <Skeleton className="h-4 w-2/3" />
                </div>
                <Card>
                    <CardContent className="pt-6 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    </CardContent>
                </Card>
            </div>
        )
    }

  return (
    <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight font-headline">
          Edit Pengguna
        </h2>
        <p className="text-muted-foreground">
          Perbarui informasi untuk pengguna <span className="font-semibold">{userData.name}</span>.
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
                         <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                            <Input value={userData.email} readOnly disabled />
                            </FormControl>
                            <FormDescription>Email tidak dapat diubah.</FormDescription>
                        </FormItem>
                        <FormItem>
                            <FormLabel>NRP</FormLabel>
                            <FormControl>
                            <Input value={userData.nrp} readOnly disabled />
                            </FormControl>
                            <FormDescription>NRP tidak dapat diubah.</FormDescription>
                        </FormItem>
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
                            name="unit"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Unit</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                                    {['Admin', 'Pimpinan', 'Kanit', 'Staf', 'Lapangan'].map(r => (
                                        <SelectItem key={r} value={r}>{r}</SelectItem>
                                    ))}
                                </SelectContent>
                                </Select>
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
                        {isSubmitting ? 'Memperbarui...' : 'Simpan Perubahan'}
                        </Button>
                    </div>
                </form>
            </Form>
        </CardContent>
      </Card>
    </div>
  );
}
