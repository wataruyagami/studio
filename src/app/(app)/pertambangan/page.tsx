export default function PertambanganPage() {
  return (
    <div className="h-full w-full grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="md:col-span-1 bg-card rounded-lg flex items-center justify-center">
        <p className="text-muted-foreground">Kolom 1</p>
      </div>
      <div className="md:col-span-1 bg-card rounded-lg flex items-center justify-center">
        <p className="text-muted-foreground">Kolom 2</p>
      </div>
      <div className="md:col-span-1 bg-card rounded-lg flex items-center justify-center">
        <p className="text-muted-foreground">Kolom 3</p>
      </div>
    </div>
  );
}
