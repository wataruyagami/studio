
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
import { AppLogo } from '@/components/icons';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { LogIn, Loader2, UserPlus, Eye, EyeOff } from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import { FirebaseError } from 'firebase/app';
import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';

const loginSchema = z.object({
  email: z.string().email('Alamat email tidak valid'),
  password: z.string().min(1, 'Password harus diisi'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = useFirestore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    }
  });

  async function onSubmit(data: LoginFormValues) {
    setIsSubmitting(true);
    if (!auth || !firestore) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Layanan autentikasi tidak tersedia.',
        });
        setIsSubmitting(false);
        return;
    }
    try {
        const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
        
        // Update last login timestamp
        const userDocRef = doc(firestore, 'users', userCredential.user.uid);
        await updateDoc(userDocRef, {
            lastLogin: serverTimestamp()
        });

        // The redirect is handled automatically by the main layout effect.
    } catch (e: unknown) {
        console.error(e);
        let title = "Login Gagal";
        let description = "Terjadi kesalahan. Silakan coba lagi.";

        if (e instanceof FirebaseError) {
            if (e.code === 'auth/user-not-found' || e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') {
                title = "Kredensial Tidak Valid";
                description = "Email atau password yang Anda masukkan salah.";
            } else if (e.code === 'auth/requests-to-this-api-identitytoolkit-method-google.cloud.identitytoolkit.v1.authenticationservice.signinwithpassword-are-blocked.') {
                title = 'Login Dinonaktifkan';
                description = 'Login dengan email/password belum diaktifkan. Hubungi administrator.';
            } else if (e.code === 'auth/api-key-not-valid') {
                title = "Konfigurasi Error";
                description = "Firebase API Key tidak valid. Hubungi administrator.";
            }
        }
        
        toast({
            variant: 'destructive',
            title: title,
            description: description,
        });
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
            <div className="flex flex-col items-center text-center gap-4 mb-2">
                <AppLogo className="h-24 w-24" />
                <div className="flex flex-col gap-1">
                    <CardTitle className="text-2xl font-normal font-['Orbitron',_sans-serif] text-yellow-500 tracking-[0.15em] drop-shadow-sm">
                        <span className="font-bold">SENTINEL</span> SYSTEM
                    </CardTitle>
                    <CardDescription>
                        Data Center Satreskrim Polres Kutai Kartanegara
                    </CardDescription>
                </div>
            </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="Masukkan email Anda" {...field} />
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
                        <Input type={showPassword ? 'text' : 'password'} placeholder="••••••••" {...field} />
                      </FormControl>
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3">
                        {showPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                      </button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex flex-col gap-2 pt-2">
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="mr-2 h-4 w-4" />
                  )}
                  {isSubmitting ? 'Logging in...' : 'Login'}
                </Button>
                <Button type="button" variant="outline" className="w-full" onClick={() => router.push('/register')}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Registrasi Anggota
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

    
