'use client';

export function Footer() {
  return (
    <footer className="flex items-center justify-center h-12 border-t px-4 md:px-6">
      <p className="text-xs text-muted-foreground">
        © {new Date().getFullYear()} Satreskrim Polres Kutai Kartanegara. All rights reserved.
      </p>
    </footer>
  );
}
