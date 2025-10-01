import { UserForm } from '@/components/users/new-form';

export default function NewUserPage() {
  return (
    <div className="space-y-4">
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
      <UserForm />
    </div>
  );
}