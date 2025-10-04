
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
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
import { Card, CardContent } from '@/components/ui/card';
import { Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useFirebase } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import React from 'react';

const userSchema = z.object({
  email: z.string().email('Email tidak valid'),
  name: z.string().min(1, 'Nama harus diisi'),
  nrp: z.string().regex(/^[0-9]{8}$/, 'NRP wajib berjumlah 8 angka'),
  pangkat: z.string().min(1, 'Pangkat harus diisi'),
  role: z.enum(['Pimpinan', 'Kanit', 'Staf', 'Lapangan']),
  subRole: z.enum(['Kapolres', 'Wakapolres', 'Kasat']).optional(),
  unit: z.enum(['Pidum', 'PPA', 'Eksus', 'Tipidter', 'Tipidkor']).optional(),
  satuan: z.string().min(1, 'Satuan harus diisi').optional(),
  password: z.string().min(8, 'Password minimal 8 karakter').regex(/^(?=.*[A-Za-z])(?=.*\d)/, 'Password harus terdiri dari huruf dan angka'),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Konfirmasi password tidak cocok',
  path: ['confirmPassword'],
}).refine(data => {
    if ((data.role === 'Kanit' || data.role === 'Staf') && !data.unit) {
        return false;
    }
    return true;
}, {
    message: 'Unit harus dipilih untuk role Kanit atau Staf',
    path: ['unit'],
}).refine(data => {
    if (data.role === 'Lapangan' && !data.satuan) {
        return false;
    }
    return true;
}, {
    message: 'Satuan harus diisi untuk role Lapangan',
    path: ['satuan'],
});


type UserFormValues = z.infer<typeof userSchema>;

const ConditionalFields = ({ control }: { control: any }) => {
  const role = useWatch({
    control,
    name: 'role',
  });

  return (
    <>
      {role === 'Pimpinan' && (
        <FormField
          control={control}
          name="subRole"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Sub Role Pimpinan</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih sub role pimpinan" />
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
      )}
      {(role === 'Kanit' || role === 'Staf') && (
         <FormField
            control={control}
            name="unit"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Unit</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                    <SelectTrigger>
                    <SelectValue placeholder="Pilih unit pengguna" />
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
      )}
      {role === 'Lapangan' && (
         <FormField
            control={control}
            name="satuan"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Satuan</FormLabel>
                <FormControl>
                <Input placeholder="cth: Satreskrim Polres Kukar" {...field} />
                </FormControl>
                <FormMessage />
            </FormItem>
            )}
        />
      )}
    </>
  );
}

export default function NewUserPage() {
    const { toast } = useToast();
    const { auth, firestore } = useFirebase();
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const form = useForm<UserFormValues>({
      resolver: zodResolver(userSchema),
      defaultValues: {
        email: '',
        name: '',
        nrp: '',
        pangkat: '',
        password: '',
        confirmPassword: '',
      }
    });
  
    async function onSubmit(data: UserFormValues) {
      setIsSubmitting(true);
      try {
        // Create user in Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
        const user = userCredential.user;

        // Prepare user profile data for Firestore
        const userProfile = {
          uid: user.uid,
          name: data.name,
          email: data.email,
          nrp: data.nrp,
          pangkat: data.pangkat,
          role: data.role,
          subRole: data.subRole || null,
          unit: data.unit || null,
          satuan: data.satuan || null,
          avatar: '',
          lastLogin: new Date(),
        };

        // Save user profile to Firestore
        await setDoc(doc(firestore, "users", user.uid), userProfile);
        
        toast({
          title: 'Pengguna Berhasil Dibuat',
          description: `Akun untuk ${data.name} telah berhasil ditambahkan.`,
        });

        form.reset();

      } catch (error) {
        console.error("Error creating user:", error);
        let description = 'Terjadi kesalahan yang tidak diketahui.';
        if (error instanceof FirebaseError) {
            if (error.code === 'auth/email-already-in-use') {
                description = 'Alamat email ini sudah digunakan oleh akun lain.';
            } else if (error.code === 'auth/weak-password') {
                description = 'Password terlalu lemah. Gunakan password yang lebih kuat.';
            }
        }
        toast({
          variant: 'destructive',
          title: 'Gagal Membuat Pengguna',
          description: description,
        });
      } finally {
        setIsSubmitting(false);
      }
    }

  return (
    <div className="space-y-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">
            Tambah Pengguna Baru
          </h2>
          <p className="text-muted-foreground">
            Isi formulir di bawah ini untuk membuat akun pengguna baru.
          </p>
        </div>
      </div>
      <Card>
      <CardContent className="pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Lengkap</FormLabel>
                      <FormControl>
                        <Input placeholder="Nama lengkap pengguna" {...field} />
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
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="email@contoh.com" {...field} />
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
                        <FormControl>
                            <Input type="password" placeholder="Minimal 8 karakter, kombinasi huruf & angka" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="confirmPassword"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Konfirmasi Password</FormLabel>
                        <FormControl>
                            <Input type="password" placeholder="Ulangi password" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
              </div>
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="nrp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>NRP</FormLabel>
                      <FormControl>
                        <Input placeholder="Nomor Registrasi Pokok" {...field} />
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
                        <Input placeholder="Pangkat pengguna" {...field} />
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
                            <SelectValue placeholder="Pilih role pengguna" />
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
                <ConditionalFields control={form.control} />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={isSubmitting}>
                <Send className="mr-2 h-4 w-4" /> 
                {isSubmitting ? 'Menambahkan...' : 'Tambah Pengguna'}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
    </div>
  );
}

    