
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { KeyRound, Save, Eye, EyeOff } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useState } from 'react';
import { getNormalizedUserInfo } from '@/lib/role-permissions';
import { useFirebase } from '@/firebase';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';

const profileSchema = z.object({
  name: z.string().min(1, 'Nama harus diisi'),
  email: z.string().email(),
  role: z.string(),
  subRole: z.string().optional(),
  unit: z.string().optional(),
  satuan: z.string().optional(),
  nrp: z.string().regex(/^[0-9]{8}$/, 'NRP wajib berjumlah 8 angka'),
  pangkat: z.string().min(1, 'Pangkat harus diisi'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
    currentPassword: z.string().min(1, 'Password saat ini harus diisi'),
    newPassword: z.string().min(8, 'Password baru minimal 8 karakter').regex(/^(?=.*[A-Za-z])(?=.*\d)/, 'Password harus terdiri dari huruf dan angka'),
    confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
    message: 'Konfirmasi password tidak cocok',
    path: ['confirmPassword'],
});

type PasswordFormValues = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const { auth } = useFirebase();
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
        name: user?.name || '',
        email: user?.email || '',
        role: user?.role || '',
        subRole: user?.subRole || '',
        unit: user?.unit || '',
        satuan: user?.satuan || '',
        nrp: user?.nrp || '',
        pangkat: user?.pangkat || '',
    }
  });

  const passwordForm = useForm<PasswordFormValues>({
      resolver: zodResolver(passwordSchema),
      defaultValues: {
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
      }
  })

  function onSubmit(data: ProfileFormValues) {
    // This form is read-only, so this function is not used for saving.
  }

  async function onPasswordSubmit(data: PasswordFormValues) {
    const currentUser = auth?.currentUser;
    if (!currentUser || !currentUser.email) {
      toast({
        variant: 'destructive',
        title: 'Sesi Tidak Valid',
        description: 'Silakan login ulang sebelum mengubah password.',
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const credential = EmailAuthProvider.credential(currentUser.email, data.currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await updatePassword(currentUser, data.newPassword);
      toast({
        title: 'Password Diubah',
        description: 'Password akun Anda telah berhasil diperbarui di Firebase Auth.',
      });
      passwordForm.reset();
    } catch (err: any) {
      const code = err?.code || '';
      const message =
        code === 'auth/wrong-password' || code === 'auth/invalid-credential'
          ? 'Password saat ini tidak sesuai.'
          : code === 'auth/too-many-requests'
          ? 'Terlalu banyak percobaan. Silakan coba beberapa saat lagi.'
          : err?.message || 'Gagal memperbarui password.';
      toast({
        variant: 'destructive',
        title: 'Gagal Mengubah Password',
        description: message,
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  }

  if (isUserLoading || !user) {
    return (
        <div className="space-y-6 p-4 md:p-6">
            <div>
                <Skeleton className="h-8 w-1/3 mb-2" />
                <Skeleton className="h-4 w-2/3" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <Skeleton className="h-6 w-1/4" />
                            <Skeleton className="h-4 w-1/2" />
                        </CardHeader>
                        <CardContent className="space-y-6">
                           <div className="flex items-center space-x-6">
                                <Skeleton className="h-20 w-20 rounded-full" />
                                <Skeleton className="h-10 w-24" />
                           </div>
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Skeleton className="h-10 w-full" />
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
                 <div>
                    <Card>
                        <CardHeader>
                            <Skeleton className="h-6 w-1/3" />
                            <Skeleton className="h-4 w-2/3" />
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
  }

  const RoleSpecificField = () => {
    const { role } = getNormalizedUserInfo(user);

    if (role === 'pimpinan') {
      return (
        <FormField
          control={profileForm.control}
          name="subRole"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Jabatan</FormLabel>
              <FormControl><Input {...field} readOnly /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    }
    if (role === 'kanit' || role === 'staf') {
      return (
        <FormField
          control={profileForm.control}
          name="unit"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Unit</FormLabel>
              <FormControl><Input {...field} readOnly /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    }
    if (role === 'lapangan') {
      return (
        <FormField
          control={profileForm.control}
          name="satuan"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Satuan Fungsi</FormLabel>
              <FormControl><Input {...field} readOnly /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight font-headline">
          Profil Pengguna
        </h2>
        <p className="text-muted-foreground">
          Kelola informasi akun dan pengaturan Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
           <Card>
            <CardHeader>
                <CardTitle>Informasi Profil</CardTitle>
                <CardDescription>Informasi ini tidak dapat diubah.</CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...profileForm}>
                <form onSubmit={profileForm.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="flex items-center space-x-6">
                         <Avatar className="h-20 w-20">
                            <AvatarImage src={user.avatar} alt={user.name} />
                            <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <Button type="button" variant="outline" disabled>Ubah Foto</Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                            control={profileForm.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Nama Lengkap</FormLabel>
                                <FormControl>
                                    <Input {...field} readOnly />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={profileForm.control}
                            name="email"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                    <Input {...field} readOnly />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={profileForm.control}
                            name="nrp"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>NRP</FormLabel>
                                <FormControl>
                                    <Input {...field} readOnly />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={profileForm.control}
                            name="pangkat"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Pangkat</FormLabel>
                                <FormControl>
                                    <Input {...field} readOnly />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={profileForm.control}
                            name="role"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Role</FormLabel>
                                <FormControl>
                                    <Input {...field} readOnly />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <RoleSpecificField />
                    </div>
                </form>
                </Form>
            </CardContent>
            </Card>
        </div>
        <div>
        <Card>
            <CardHeader>
                <CardTitle>Ubah Password</CardTitle>
                <CardDescription>Pastikan Anda menggunakan password yang kuat.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Form {...passwordForm}>
                    <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
                        <FormField
                            control={passwordForm.control}
                            name="currentPassword"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Password Saat Ini</FormLabel>
                                <div className="relative">
                                    <FormControl>
                                        <Input type={showCurrentPassword ? 'text' : 'password'} {...field} />
                                    </FormControl>
                                    <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3">
                                        {showCurrentPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                                    </button>
                                </div>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={passwordForm.control}
                            name="newPassword"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Password Baru</FormLabel>
                                <div className="relative">
                                    <FormControl>
                                        <Input type={showNewPassword ? 'text' : 'password'} placeholder="Min 8 karakter, huruf & angka" {...field} />
                                    </FormControl>
                                    <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3">
                                        {showNewPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                                    </button>
                                </div>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={passwordForm.control}
                            name="confirmPassword"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Konfirmasi Password Baru</FormLabel>
                                <div className="relative">
                                <FormControl>
                                    <Input type={showConfirmPassword ? 'text' : 'password'} {...field} />
                                </FormControl>
                                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3">
                                        {showConfirmPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                                    </button>
                                </div>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="flex justify-end pt-2">
                            <Button type="submit" disabled={isUpdatingPassword}>
                                <KeyRound className="mr-2 h-4 w-4" />
                                {isUpdatingPassword ? 'Menyimpan...' : 'Ubah Password'}
                            </Button>
                        </div>
                    </form>
                 </Form>
            </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}
