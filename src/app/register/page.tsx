
'use client';

import React, { useState, useEffect, useRef } from 'react';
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
import { Input, type InputProps } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AppLogo } from '@/components/icons';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { ShieldCheck, KeyRound, Send, Loader2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getFirestore, serverTimestamp, setDoc } from 'firebase/firestore';
import 'react-phone-number-input/style.css';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import { FirebaseError } from 'firebase/app';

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
  nrp: z.string().regex(/^[0-9]{8}$/, 'NRP wajib berjumlah 8 angka'),
  pangkat: z.string().min(1, 'Pangkat harus diisi'),
  satuan: z.string().min(1, 'Satuan harus diisi'),
  email: z.string().email('Alamat email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
});
type RegistrationFormValues = z.infer<typeof registrationSchema>;

const CustomPhoneInput = React.forwardRef<HTMLInputElement, InputProps>((props, ref) => {
  return <Input ref={ref} {...props} />;
});
CustomPhoneInput.displayName = 'CustomPhoneInput';


export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = auth ? getFirestore(auth.app) : null;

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
        nrp: '',
        pangkat: '',
        satuan: '',
        email: '',
        password: '',
    },
  });

  useEffect(() => {
    if (!auth) return;

    if (!recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
            'size': 'invisible',
            'callback': () => {
              // reCAPTCHA solved.
            }
        });
    }

    // Cleanup function
    return () => {
        if (recaptchaVerifierRef.current) {
            // Instead of clear(), which can cause issues, we re-render to null
            recaptchaVerifierRef.current.render().then((widgetId) => {
                if (typeof widgetId === 'number') {
                    // In some versions, you might need to directly interact with grecaptcha
                    // but usually just letting it go is fine. For stability, we avoid .clear().
                }
            });
        }
    };
  }, [auth]);

  const onSendOtp = async (data: PhoneFormValues) => {
    setIsSubmitting(true);
    try {
      if (!auth) throw new Error('Layanan autentikasi tidak tersedia.');
      const appVerifier = recaptchaVerifierRef.current;
      if (!appVerifier) throw new Error('Recaptcha verifier not initialized.');

      const result = await signInWithPhoneNumber(auth, data.phone, appVerifier);
      setConfirmationResult(result);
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
      if (!confirmationResult) throw new Error('Konfirmasi OTP tidak ditemukan. Silakan ulangi dari awal.');
      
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
        if (!auth || !firestore) throw new Error('Layanan tidak tersedia.');
        
        const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
        const user = userCredential.user;

        const newUserProfile = {
            uid: user.uid,
            name: data.name,
            email: data.email,
            phone: phoneNumber,
            nrp: data.nrp,
            pangkat: data.pangkat,
            satuan: data.satuan,
            role: 'Lapangan', // Default role for self-registration
            avatar: '',
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp(),
        };

        const userDocRef = doc(firestore, 'users', user.uid);
        await setDoc(userDocRef, newUserProfile);

        toast({
            title: 'Registrasi Berhasil',
            description: 'Akun Anda telah dibuat. Anda akan diarahkan ke dashboard.',
        });

        setTimeout(() => router.push('/dashboard'), 2000);

    } catch (error: any) {
        console.error("Error during registration:", error);
        let description = 'Terjadi kesalahan. Silakan coba lagi.';
        if (error instanceof FirebaseError) {
          if (error.code === 'auth/email-already-in-use') {
            description = 'Alamat email ini sudah terdaftar. Silakan gunakan email lain atau login.';
          } else {
            description = error.message;
          }
        }
        toast({
            variant: 'destructive',
            title: 'Registrasi Gagal',
            description: description,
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
                            international
                            defaultCountry="ID"
                            inputComponent={CustomPhoneInput}
                            {...field}
                          />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                   {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
                   {isSubmitting ? 'Mengirim...' : 'Kirim Kode OTP'}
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
                  {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
                  {isSubmitting ? 'Memverifikasi...' : 'Verifikasi OTP'}
                </Button>
                <Button type="button" variant="link" className="w-full" onClick={() => setStep(1)}>Ubah Nomor HP</Button>
              </form>
            </Form>
          )}

          {step === 3 && (
             <Form {...registrationForm}>
                <form onSubmit={registrationForm.handleSubmit(onRegister)} className="space-y-4">
                    <p className="text-sm text-muted-foreground">Langkah 3: Lengkapi data diri dan buat akun Anda. Nomor HP <strong>{phoneNumber}</strong> telah terverifikasi.</p>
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
                                <FormControl><Input type="email" placeholder="contoh@email.com" {...field} /></FormControl>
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
                                <div className="relative">
                                    <FormControl>
                                        <Input type={showPassword ? 'text' : 'password'} placeholder="Min. 8 karakter" {...field} />
                                    </FormControl>
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3">
                                        {showPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                                    </button>
                                </div>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <div className="pt-2">
                        <Button type="submit" className="w-full" disabled={isSubmitting}>
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" /> }
                            {isSubmitting ? 'Menyimpan...' : 'Selesaikan Pendaftaran'}
                        </Button>
                    </div>
                </form>
             </Form>
          )}

        </CardContent>
      </Card>
    </div>
  );
}
