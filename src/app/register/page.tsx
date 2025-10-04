
'use client';

import React, { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, Controller } from 'react-hook-form';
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
import { ShieldCheck, Phone, KeyRound, User, Mail, Briefcase, Building, Send, ArrowLeft } from 'lucide-react';
import { useAuth, setDocumentNonBlocking } from '@/firebase';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { doc, getFirestore } from 'firebase/firestore';
import 'react-phone-number-input/style.css';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import { cn } from '@/lib/utils';

declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
    confirmationResult?: ConfirmationResult;
  }
}

const phoneSchema = z.object({
  phone: z.string().refine(isValidPhoneNumber, { message: 'Nomor telepon tidak valid' }),
});
type PhoneFormValues = z.infer<typeof phoneSchema>;

const otpSchema = z.object({
  otp: z.string().min(6, 'Kode OTP harus 6 digit'),
});
type OtpFormValues = z.infer<typeof otpSchema>;

const registrationSchema = z.object({
  name: z.string().min(1, 'Nama harus diisi'),
  email: z.string().email('Email tidak valid'),
  nrp: z.string().regex(/^[0-9]{8}$/, 'NRP wajib berjumlah 8 angka'),
  pangkat: z.string().min(1, 'Pangkat harus diisi'),
  satuan: z.string().min(1, 'Satuan harus diisi'),
  password: z.string().min(8, 'Password minimal 8 karakter').regex(/^(?=.*[A-Za-z])(?=.*\d)/, 'Password harus terdiri dari huruf dan angka'),
});
type RegistrationFormValues = z.infer<typeof registrationSchema>;

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = getFirestore(auth.app);

  const phoneForm = useForm<PhoneFormValues>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone: '' },
  });

  const otpForm = useForm<OtpFormValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  });

  const registrationForm = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
        name: '',
        email: '',
        nrp: '',
        pangkat: '',
        satuan: '',
        password: '',
    },
  });

  useEffect(() => {
    if (!auth) return;
    window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      'size': 'invisible',
      'callback': (response: any) => {
        // reCAPTCHA solved, allow signInWithPhoneNumber.
      }
    });

    return () => {
      window.recaptchaVerifier?.clear();
    };
  }, [auth]);

  const onSendOtp = async (data: PhoneFormValues) => {
    setIsSubmitting(true);
    try {
      const appVerifier = window.recaptchaVerifier;
      if (!appVerifier) throw new Error('Recaptcha verifier not initialized.');

      const confirmationResult = await signInWithPhoneNumber(auth, data.phone, appVerifier);
      window.confirmationResult = confirmationResult;
      setPhoneNumber(data.phone);
      setStep(2);
      toast({ title: 'OTP Terkirim', description: 'Silakan cek HP Anda untuk kode verifikasi.' });
    } catch (error: any) {
      console.error("Error sending OTP:", error);
      toast({
        variant: 'destructive',
        title: 'Gagal Mengirim OTP',
        description: error.message || 'Silakan coba lagi.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onVerifyOtp = async (data: OtpFormValues) => {
    setIsSubmitting(true);
    try {
      const confirmationResult = window.confirmationResult;
      if (!confirmationResult) throw new Error('Konfirmasi OTP tidak ditemukan.');

      await confirmationResult.confirm(data.otp);
      setStep(3);
      toast({ title: 'Nomor HP Terverifikasi', description: 'Silakan lanjutkan pendaftaran.' });
    } catch (error: any) {
      console.error("Error verifying OTP:", error);
      toast({
        variant: 'destructive',
        title: 'Gagal Verifikasi OTP',
        description: 'Kode OTP salah. Silakan coba lagi.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const onRegister = async (data: RegistrationFormValues) => {
    setIsSubmitting(true);
    try {
        const user = auth.currentUser;
        if (!user) throw new Error('Verifikasi pengguna tidak ditemukan.');

        // 1. Create user data object
        const newUserProfile = {
            uid: user.uid,
            name: data.name,
            email: data.email,
            nrp: data.nrp,
            pangkat: data.pangkat,
            satuan: data.satuan,
            role: 'Lapangan',
            avatar: '',
            lastLogin: new Date(),
        };

        // 2. Save user profile to Firestore
        const userDocRef = doc(firestore, 'users', user.uid);
        setDocumentNonBlocking(userDocRef, newUserProfile, { merge: true });

        // NOTE: We don't need to create a password here as the user is already
        // authenticated with their phone number. For a full app, you might want to
        // link the email/password credential here, but for this flow, phone auth is sufficient.

        toast({
            title: 'Registrasi Berhasil',
            description: 'Akun Anda telah dibuat. Anda akan diarahkan ke dashboard.',
        });

        // Redirect to dashboard after a short delay
        setTimeout(() => router.push('/dashboard'), 2000);

    } catch (error: any) {
        console.error("Error during registration:", error);
        toast({
            variant: 'destructive',
            title: 'Registrasi Gagal',
            description: error.message || 'Terjadi kesalahan. Silakan coba lagi.',
        });
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <div id="recaptcha-container"></div>
      <Card className="w-full max-w-md">
        <CardHeader>
            <div className="flex items-center gap-4 mb-2">
                <AppLogo className="h-14 w-14" />
                <div>
                    <CardTitle className="text-2xl font-headline">Registrasi Anggota</CardTitle>
                    <CardDescription>
                        Daftarkan diri Anda sebagai anggota lapangan.
                    </CardDescription>
                </div>
            </div>
        </CardHeader>
        <CardContent>
          {step === 1 && (
            <Form {...phoneForm}>
              <form onSubmit={phoneForm.handleSubmit(onSendOtp)} className="space-y-6">
                <p className="text-sm text-muted-foreground">Langkah 1: Masukkan nomor HP aktif untuk menerima kode verifikasi (OTP).</p>
                <FormField
                  control={phoneForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nomor Handphone</FormLabel>
                      <FormControl>
                        <PhoneInput
                          {...field}
                          international
                          defaultCountry="ID"
                          className={cn(
                            'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
                            'text-foreground'
                           )}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  <ShieldCheck className="mr-2" /> Kirim Kode OTP
                </Button>
                <Button type="button" variant="link" className="w-full" onClick={() => router.push('/login')}>Kembali ke Login</Button>
              </form>
            </Form>
          )}

          {step === 2 && (
            <Form {...otpForm}>
              <form onSubmit={otpForm.handleSubmit(onVerifyOtp)} className="space-y-6">
                <p className="text-sm text-muted-foreground">Langkah 2: Masukkan 6 digit kode OTP yang dikirim ke nomor <strong>{phoneNumber}</strong>.</p>
                <FormField
                  control={otpForm.control}
                  name="otp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kode OTP</FormLabel>
                      <FormControl>
                        <Input placeholder="123456" {...field} maxLength={6} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  <KeyRound className="mr-2" /> Verifikasi OTP
                </Button>
                <Button type="button" variant="link" className="w-full" onClick={() => setStep(1)}>Ubah Nomor HP</Button>
              </form>
            </Form>
          )}

          {step === 3 && (
             <Form {...registrationForm}>
                <form onSubmit={registrationForm.handleSubmit(onRegister)} className="space-y-4">
                    <p className="text-sm text-muted-foreground">Langkah 3: Lengkapi data diri Anda. Nomor HP Anda <strong>{phoneNumber}</strong> telah terverifikasi.</p>
                    <FormField
                        control={registrationForm.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nama Lengkap</FormLabel>
                                <FormControl><Input placeholder="Nama sesuai KTA" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={registrationForm.control}
                        name="nrp"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>NRP</FormLabel>
                                <FormControl><Input placeholder="8 digit NRP" {...field} maxLength={8} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={registrationForm.control}
                        name="pangkat"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Pangkat</FormLabel>
                                <FormControl><Input placeholder="Pangkat terakhir" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={registrationForm.control}
                        name="satuan"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Satuan</FormLabel>
                                <FormControl><Input placeholder="cth: Satreskrim Polres Kukar" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={registrationForm.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl><Input type="email" placeholder="email@contoh.com" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={registrationForm.control}
                        name="password"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Password</FormLabel>
                                <FormControl><Input type="password" placeholder="Min. 8 karakter (huruf & angka)" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                        <Send className="mr-2" /> Selesaikan Pendaftaran
                    </Button>
                </form>
             </Form>
          )}

        </CardContent>
      </Card>
    </div>
  );
}
