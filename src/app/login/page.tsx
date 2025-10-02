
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
import { LogIn, UserPlus } from 'lucide-react';

const loginSchema = z.object({
  nrp: z.string().min(1, 'NRP harus diisi'),
  password: z.string().min(1, 'Password harus diisi'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      nrp: '',
      password: '',
    }
  });

  function onSubmit(data: LoginFormValues) {
    // Mock login logic
    console.log('Login attempt with:', data);
    toast({
      title: 'Login Berhasil (Mode Demo)',
      description: 'Anda akan diarahkan ke dashboard.',
    });
    // In a real app, you'd verify credentials and set a session
    router.push('/dashboard');
  }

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
                name="nrp"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>NRP</FormLabel>
                    <FormControl>
                      <Input type="text" placeholder="Masukkan NRP Anda" {...field} />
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
                <Button type="submit" className="w-full">
                  <LogIn className="mr-2" />
                  Login
                </Button>
                <Button type="button" variant="outline" className="w-full" onClick={() => toast({ title: 'Fitur Dalam Pengembangan', description: 'Halaman registrasi sedang disiapkan.' })}>
                  <UserPlus className="mr-2" />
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
