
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
import { LogIn, Loader2, UserPlus } from 'lucide-react';
import { useAuth } from '@/firebase';
import { FirebaseError } from 'firebase/app';
import { useEffect, useState } from 'react';
import { useUser } from '@/hooks/use-user';
import { signInWithEmailAndPassword } from 'firebase/auth';

const loginSchema = z.object({
  email: z.string().email('Alamat email tidak valid'),
  password: z.string().min(1, 'Password harus diisi'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // If the user is already loaded and exists, redirect them away from login.
    // This is a client-side safeguard. The middleware should handle the initial redirect.
    if (!isUserLoading && user) {
      router.replace('/dashboard');
    }
  }, [user, isUserLoading, router]);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    }
  });

  async function onSubmit(data: LoginFormValues) {
    setIsSubmitting(true);
    if (!auth) {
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
        const idToken = await userCredential.user.getIdToken();

        // Send the token to your API route to set the session cookie
        await fetch('/api/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ idToken }),
        });
        
        // Refresh the page to let the middleware handle the redirect
        router.refresh();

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

  // Don't render a loader here. The middleware prevents authenticated users from
  // seeing this page. The useEffect handles client-side redirects if the auth
  // state changes while the user is on this page. Just render the form.
  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card>
        <CardHeader>
            <div className="flex items-center gap-4 mb-2">
                <AppLogo className="h-16 w-16" />
                <div>
                    <CardTitle className="text-2xl font-headline">Mastermind Report</CardTitle>
                    <CardDescription>
                        Satuan Reserse Kriminal Polres Kutai Kartanegara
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
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex flex-col gap-2 pt-2">
                <Button type="submit" className="w-full" disabled={isSubmitting || isUserLoading}>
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
