
'use client';

export function Footer() {
  return (
    <footer className="flex items-center justify-center h-12 bg-card border-t-2 px-4 md:px-6">
      <p className="text-xs text-muted-foreground">
        © {new Date().getFullYear()} Satreskrim Polres Kutai Kartanegara. All rights reserved. | Developed by <span className="italic">Gusti Roby N, Elnath Splendidta, Redika Silalahi</span>
      </p>
    </footer>
  );
}
