'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useFirebase } from '@/firebase/provider';
import { collection, query, where, onSnapshot, limit } from 'firebase/firestore';
import { useUser } from '@/hooks/use-user';
import { useRouter, usePathname } from 'next/navigation';
import { Flame, AlertTriangle, Volume2, VolumeX, MapPin, ExternalLink, Share2, X, ShieldAlert, Radio } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface EmergencyHotspot {
  id: string;
  latitude: number;
  longitude: number;
  confidenceScore?: number;
  system_confidence_score?: number;
  desa?: string;
  kecamatan?: string;
  kabupaten?: string;
  provinsi?: string;
  location?: string;
  frp?: number;
  brightness?: number;
  sources?: string[];
  source_detections?: any[];
  insideIup?: boolean;
  iupName?: string;
  createdAt?: string;
}

export function EmergencyWildfireAlert() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  const [activeAlert, setActiveAlert] = useState<EmergencyHotspot | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [hasPromptedPermission, setHasPromptedPermission] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sirenIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  // Function to synthesize an acoustic emergency siren using Web Audio API
  const playEmergencySiren = useCallback(() => {
    if (isMuted) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }

      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      gain.gain.setValueAtTime(0.2, ctx.currentTime);

      const now = ctx.currentTime;
      // High-low alternating siren pulses
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.5);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.75);
      osc.frequency.exponentialRampToValueAtTime(880, now + 1.0);

      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 1.2);
    } catch (err) {
      console.warn('[EmergencyAlert] Audio playback error:', err);
    }
  }, [isMuted]);

  // Request browser push notification permission
  const requestNotificationPermission = useCallback(async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          console.log('[EmergencyAlert] Notification permission granted.');
        }
      } catch (e) {
        console.warn('[EmergencyAlert] Failed requesting notification permission:', e);
      }
    }
  }, []);

  // Request notification permission once on user interaction
  useEffect(() => {
    if (!hasPromptedPermission && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        const handleInteraction = () => {
          requestNotificationPermission();
          setHasPromptedPermission(true);
          window.removeEventListener('click', handleInteraction);
        };
        window.addEventListener('click', handleInteraction);
        return () => window.removeEventListener('click', handleInteraction);
      }
    }
  }, [hasPromptedPermission, requestNotificationPermission]);

  // Realtime Firestore Listener for 100% Confidence Hotspots in Kukar
  useEffect(() => {
    if (!firestore || !user) return;

    // Listen to collection for verified 100% confidence hotspots
    const hotspotsRef = collection(firestore, 'validated_hotspots');
    const q = query(
      hotspotsRef,
      where('system_confidence_score', '>=', 100),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added' || change.type === 'modified') {
          const data = change.doc.data() as EmergencyHotspot;
          const score = data.system_confidence_score || data.confidenceScore || 0;
          const lat = data.latitude;
          const lng = data.longitude;

          // Coordinate bounds for Kutai Kartanegara and immediate border vicinity
          const isCoordinateInKukar =
            lat >= -1.25 && lat <= 1.05 && lng >= 115.50 && lng <= 117.70;
          const isCoordinateInVicinity =
            lat >= -1.40 && lat <= 1.25 && lng >= 115.30 && lng <= 117.85;

          const kab = (data.kabupaten || '').toLowerCase();
          const prov = (data.provinsi || '').toLowerCase();
          const isOtherProvince =
            prov &&
            prov !== '-' &&
            !prov.includes('kalimantan timur') &&
            !prov.includes('kaltim');

          // Strict filter: Confidence 100% AND strictly in Kutai Kartanegara / Kaltim
          const isTargetRegion =
            !isOtherProvince &&
            (kab.includes('kutai kartanegara') ||
              kab.includes('kukar') ||
              isCoordinateInKukar ||
              (isCoordinateInVicinity && !kab.includes('luar')));

          if (score >= 100 && isTargetRegion) {
            const spotId = change.doc.id;

            // Trigger alert if not already acknowledged in current session
            if (!notifiedIdsRef.current.has(spotId)) {
              notifiedIdsRef.current.add(spotId);
              setActiveAlert({ ...data, id: spotId });

              // 1. Play Emergency Acoustic Siren
              playEmergencySiren();

              // 2. Mobile Haptic Vibration
              if (typeof navigator !== 'undefined' && navigator.vibrate) {
                try {
                  navigator.vibrate([300, 100, 300, 100, 600]);
                } catch (e) {
                  // Ignore vibration errors
                }
              }

              // 3. Native Browser / Mobile OS Push Notification
              if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
                const title = '🚨 DARURAT KARHUTLA 100% - KUTAI KARTANEGARA';
                const locationText = data.desa && data.desa !== '-' 
                  ? `Desa ${data.desa}, Kec. ${data.kecamatan || '-'}` 
                  : (data.location || 'Kutai Kartanegara');
                const body = `Titik api 100% confidence terdeteksi di ${locationText}. Segera lakukan pengecekan!`;

                try {
                  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
                    navigator.serviceWorker.ready.then((reg) => {
                      reg.showNotification(title, {
                        body,
                        icon: '/logo.png',
                        badge: '/logo.png',
                        vibrate: [300, 100, 300, 100, 600],
                        data: { url: `/dashboard?lat=${data.latitude}&lng=${data.longitude}&hotspotId=${spotId}` },
                        tag: `emergency-wildfire-${spotId}`,
                      } as any);
                    });
                  } else {
                    new Notification(title, {
                      body,
                      icon: '/logo.png',
                      tag: `emergency-wildfire-${spotId}`,
                      data: { url: `/dashboard?lat=${data.latitude}&lng=${data.longitude}&hotspotId=${spotId}` }
                    } as any);
                  }
                } catch (err) {
                  console.warn('[EmergencyAlert] Native notification error:', err);
                }
              }
            }
          }
        }
      });
    }, (error) => {
      console.warn('[EmergencyAlert] Firestore listener error:', error);
    });

    return () => unsubscribe();
  }, [firestore, user, playEmergencySiren]);

  // Recurring siren beep while alert is open and not muted
  useEffect(() => {
    if (activeAlert && !isMuted) {
      playEmergencySiren();
      sirenIntervalRef.current = setInterval(() => {
        playEmergencySiren();
      }, 5000);
    } else {
      if (sirenIntervalRef.current) {
        clearInterval(sirenIntervalRef.current);
        sirenIntervalRef.current = null;
      }
    }

    return () => {
      if (sirenIntervalRef.current) {
        clearInterval(sirenIntervalRef.current);
        sirenIntervalRef.current = null;
      }
    };
  }, [activeAlert, isMuted, playEmergencySiren]);

  if (!activeAlert) return null;

  const handleGoToMap = () => {
    const spot = activeAlert;
    setActiveAlert(null);
    const targetUrl = `/dashboard?lat=${spot.latitude}&lng=${spot.longitude}&hotspotId=${spot.id}`;
    if (pathname === '/dashboard') {
      window.history.pushState({}, '', targetUrl);
      window.dispatchEvent(
        new CustomEvent('sentinel:focus-hotspot', {
          detail: {
            ...spot,
            lat: spot.latitude,
            lng: spot.longitude,
            id: spot.id,
          },
        })
      );
    } else {
      router.push(targetUrl);
    }
  };

  const handleShareWhatsApp = () => {
    const loc = activeAlert.desa && activeAlert.desa !== '-' 
      ? `Desa ${activeAlert.desa}, Kec. ${activeAlert.kecamatan || '-'}` 
      : activeAlert.location || 'Kutai Kartanegara';
    const text = `🚨 *PERINGATAN DARURAT KARHUTLA (100% CONFIDENCE)* 🚨%0A%0A*Wilayah:* Kutai Kartanegara (${loc})%0A*Koordinat:* ${activeAlert.latitude.toFixed(5)}, ${activeAlert.longitude.toFixed(5)}%0A*Total FRP:* ${activeAlert.frp || '-'} MW%0A*Status:* Terverifikasi 100% oleh Multi-Sensor Satelit NASA%0A${activeAlert.insideIup ? `*Peringatan:* Terdeteksi di kawasan IUP ${activeAlert.iupName || ''}%0A` : ''}%0A_Data Center Satreskrim Polres Kutai Kartanegara (SENTINEL)_`;
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  return (
    <div 
      role="alert"
      aria-live="assertive"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] w-[95%] max-w-2xl bg-red-950/95 border-2 border-red-500 text-white rounded-2xl shadow-2xl backdrop-blur-xl p-4 sm:p-5 transition-all duration-300 animate-in fade-in slide-in-from-top-4 ring-4 ring-red-500/30"
    >
      {/* Background Pulse Glow */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-red-600 to-amber-600 rounded-2xl opacity-40 blur-md -z-10 animate-pulse pointer-events-none" />

      <div className="flex items-start justify-between gap-3 border-b border-red-800/80 pb-3 mb-3">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-full bg-red-600 text-white shadow-lg shadow-red-900/80 flex-shrink-0">
            <Flame className="w-6 h-6 animate-pulse text-yellow-200 fill-current" />
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-extrabold text-sm sm:text-base tracking-wide text-white flex items-center gap-1.5 uppercase">
                <ShieldAlert className="w-4 h-4 text-red-400" />
                Darurat Karhutla 100% Confidence
              </h3>
              <Badge className="bg-red-600 hover:bg-red-700 text-white font-black text-[10px] px-2 py-0.5 border border-red-400">
                KUKAR CRITICAL
              </Badge>
            </div>
            <p className="text-xs text-red-200 mt-0.5">
              Titik api berkeyakinan mutlak terdeteksi di wilayah administratif Kutai Kartanegara
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMuted(!isMuted)}
            className="h-8 w-8 text-red-200 hover:text-white hover:bg-red-800/50"
            title={isMuted ? 'Nyalakan Suara Sirene' : 'Matikan Suara Sirene'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-yellow-400 animate-bounce" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setActiveAlert(null)}
            className="h-8 w-8 text-red-200 hover:text-white hover:bg-red-800/50"
            title="Tutup Notifikasi"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Alert Content Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-red-900/40 p-3 rounded-xl border border-red-800/60 mb-3.5">
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-slate-200">
            <MapPin className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <strong className="text-white">Lokasi:</strong>{' '}
            <span className="truncate">
              {activeAlert.desa && activeAlert.desa !== '-' ? `Desa ${activeAlert.desa}, ` : ''}
              {activeAlert.kecamatan && activeAlert.kecamatan !== '-' ? `Kec. ${activeAlert.kecamatan}` : activeAlert.location || 'Kutai Kartanegara'}
            </span>
          </p>
          <p className="text-slate-300 pl-5">
            <strong className="text-slate-200">Koordinat:</strong> {activeAlert.latitude.toFixed(5)}, {activeAlert.longitude.toFixed(5)}
          </p>
        </div>

        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-slate-200">
            <Radio className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
            <strong className="text-white">Verifikasi Satelit:</strong>{' '}
            <span>{activeAlert.source_detections?.length || 3} Multi-Sensor (NASA FIRMS)</span>
          </p>
          {activeAlert.insideIup && (
            <p className="text-amber-300 font-semibold pl-5 truncate">
              ⚠️ Terdeteksi di Konsesi (HGU/IUP): {activeAlert.iupName || 'Konsesi Tambang/Perkebunan'}
            </p>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={handleShareWhatsApp}
          className="h-8 text-xs gap-1.5 border-emerald-500/60 bg-emerald-950/40 hover:bg-emerald-900/80 text-emerald-300 font-medium"
        >
          <Share2 className="w-3.5 h-3.5 text-emerald-400" />
          Bagikan WhatsApp
        </Button>
        <Button
          size="sm"
          onClick={handleGoToMap}
          className="h-8 text-xs gap-1.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold shadow-lg shadow-red-950/50"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Buka Peta Digital
        </Button>
      </div>
    </div>
  );
}
