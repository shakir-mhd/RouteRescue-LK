'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { LocateFixed, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { calculateDistanceKm, type Incident, type Mechanic } from '../utils/store';
import type { RoadHazard } from '../utils/secureApi';

const HAZARD_KM = 2;

interface MapDashboardProps {
  gpsLocation: [number, number] | null;
  mapCenter: [number, number];
  myRequest: Incident | null;
  hazards: RoadHazard[];
  mechanics: Mechanic[];
  reportMode: boolean;
  reportLocation: [number, number];
  onReportLocationChange: (lat: number, lng: number) => void;
  onLocateMe: () => void;
  zoom: number;
}

const MapInner = dynamic(() => import('./MapInner'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-slate-950 text-sm text-slate-400">Loading the map...</div>
  ),
});

function playBeep(ctx: AudioContext) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = 880;
  gain.gain.setValueAtTime(0.15, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.4);
}

export default function MapDashboard({
  gpsLocation,
  mapCenter,
  myRequest,
  hazards,
  mechanics,
  reportMode,
  reportLocation,
  onReportLocationChange,
  onLocateMe,
  zoom,
}: MapDashboardProps) {
  const [soundOn, setSoundOn] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);

  const nearHazard =
    !!gpsLocation && hazards.some((h) => calculateDistanceKm(gpsLocation[0], gpsLocation[1], h.lat, h.lng) <= HAZARD_KM);

  // One beep when the driver enters a hazard area, not again and again
  useEffect(() => {
    if (nearHazard && soundOn && audioRef.current) playBeep(audioRef.current);
  }, [nearHazard, soundOn]);

  const toggleSound = () => {
    // Browsers only allow sound after a tap, so it is prepared here
    audioRef.current ??= new AudioContext();
    audioRef.current.resume();
    setSoundOn((on) => !on);
  };

  const pins = [
    ...hazards.map((h) => ({
      id: `hazard-${h.lat}-${h.lng}-${h.reportedAt}`,
      category: h.category,
      lat: h.lat,
      lng: h.lng,
      status: 'Breakdown in this area',
      timestamp: h.reportedAt,
    })),
    ...(myRequest ? [myRequest] : []),
  ];

  const controlClass =
    'grid h-11 w-11 cursor-pointer place-items-center rounded-xl border shadow-lg transition active:scale-95';

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-slate-950">
      <div className="absolute inset-0 z-10">
        <MapInner
          userLocation={gpsLocation || mapCenter}
          showUserMarker={!!gpsLocation}
          mapCenter={mapCenter}
          incidents={pins}
          mechanics={mechanics}
          reportMode={reportMode}
          reportLocation={reportLocation}
          onReportLocationChange={onReportLocationChange}
          zoom={zoom}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-4 top-18 z-40 flex items-start justify-end gap-3">
        {nearHazard && (
          <div role="status" className="pointer-events-auto flex flex-grow items-center gap-3 rounded-xl border border-red-400 bg-red-700 px-4 py-2.5 text-white shadow-lg sm:max-w-md">
            <ShieldAlert size={22} className="shrink-0" />
            <div className="text-sm leading-snug">
              <strong className="block">Breakdown nearby</strong>
              Within about {HAZARD_KM} km. Please drive carefully.
            </div>
          </div>
        )}
        <div className="pointer-events-auto flex flex-col gap-2">
          <button
            type="button"
            onClick={onLocateMe}
            aria-label="Show my location"
            title="Show my location"
            className={`${controlClass} border-slate-700 bg-slate-900 text-cyan-300 hover:bg-slate-800`}
          >
            <LocateFixed size={20} />
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundOn}
            aria-label="Sound for nearby breakdowns"
            title={soundOn ? 'Turn alert sound off' : 'Turn alert sound on'}
            className={`${controlClass} ${soundOn ? 'border-orange-300 bg-accent-orange text-slate-950' : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'}`}
          >
            {soundOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
}
