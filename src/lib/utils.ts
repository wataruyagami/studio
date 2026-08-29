import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatShortAddress(address: string | undefined | null): string {
  if (!address) return '-';
  
  let short = address;
  const toRemove = [
    /,\s*Kabupaten Kutai Kartanegara/gi,
    /,\s*Kutai Kartanegara/gi,
    /,\s*Kukar/gi,
    /,\s*Kalimantan Timur/gi,
    /,\s*Kaltim/gi,
    /,\s*\d{5}/g, 
    /Kabupaten Kutai Kartanegara/gi,
    /Kutai Kartanegara/gi,
    /Kalimantan Timur/gi,
    /\b\d{5}\b/g 
  ];

  for (const regex of toRemove) {
    short = short.replace(regex, '');
  }

  // Remove trailing or double commas
  short = short.replace(/,\s*$/, '').replace(/,\s*,/g, ',').trim();
  
  // Try to limit to 2 parts (Desa, Kecamatan)
  const parts = short.split(',').map(p => p.trim()).filter(Boolean);
  if (parts.length > 2) {
      return parts.slice(0, 2).join(', ');
  }
  
  return short || address;
}
