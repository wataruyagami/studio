export default function DashboardPage() {
  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="flex-1 rounded-lg bg-card p-4">
        <p className="text-sm text-muted-foreground">Baris Atas (1/6)</p>
      </div>
      <div className="flex-[5] rounded-lg bg-card p-4">
        <p className="text-sm text-muted-foreground">Baris Bawah (5/6)</p>
      </div>
    </div>
  );
}
