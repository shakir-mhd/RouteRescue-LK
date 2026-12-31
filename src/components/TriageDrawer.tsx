'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, BatteryCharging, CheckCircle2, Clock, Flame, Navigation, ShieldAlert, Star } from 'lucide-react';
import { calculateDistanceKm, type Mechanic } from '@/utils/store';
import { quotePrice, type PriceSettings } from '@/utils/secureApi';

// A simple guess for city roads: 2 minutes to leave, then about 24 km/h
export const estimateMinutes = (distanceKm: number) => Math.max(3, Math.round(2 + distanceKm * 2.5));

const SYMPTOMS = [
  { id: 'Flat Tire', label: 'Flat tyre', description: 'Puncture or damaged wheel', icon: AlertTriangle },
  { id: "Electrical/Won't Start", label: "Won't start", description: 'Dead battery or electrical fault', icon: BatteryCharging },
  { id: 'Smoke/Overheating', label: 'Smoke or overheating', description: 'Smoke, coolant leak or hot engine', icon: Flame },
  { id: 'Completely Stalled', label: 'Stopped on the road', description: 'Sudden loss of power', icon: ShieldAlert },
];

interface TriageDrawerProps {
  location: [number, number];
  garages: Mechanic[];
  prices: PriceSettings | null;
  ratings: Map<string, { average: number; count: number }>;
  onBack: () => void;
  onSubmit: (category: string, garageId: string) => Promise<string | null>;
}

export default function TriageDrawer({ location, garages, prices, ratings, onBack, onSubmit }: TriageDrawerProps) {
  const [symptom, setSymptom] = useState<string | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const options = garages
    .map((garage) => ({
      garage,
      id: String(garage.id),
      distanceKm: calculateDistanceKm(location[0], location[1], garage.lat, garage.lng),
      full: (garage.activeJobs || 0) >= (garage.maxCapacity || 1),
    }))
    .filter((o) => o.garage.isOpen && o.distanceKm <= o.garage.radius)
    .sort((a, b) => Number(a.full) - Number(b.full) || a.distanceKm - b.distanceKm);
  const free = options.filter((o) => !o.full);
  const selected = free.find((o) => o.id === chosenId) || free[0];

  const handleSubmit = async () => {
    if (!symptom || !selected) return;
    setBusy(true);
    setError('');
    const problem = await onSubmit(symptom, selected.id);
    if (problem) {
      setError(problem);
      setBusy(false);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={busy ? undefined : onBack}
        className="fixed inset-0 z-[1100] bg-slate-950/60"
      />
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="triage-title"
        onKeyDown={(e) => e.key === 'Escape' && !busy && onBack()}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 280 }}
        className="fixed inset-x-0 bottom-0 z-[1200] mx-auto flex max-h-[88dvh] max-w-lg flex-col rounded-t-3xl border border-b-0 border-slate-700 bg-slate-900 shadow-2xl"
      >
        <div className="space-y-6 overflow-y-auto p-5">
          <h2 id="triage-title" className="text-lg font-bold">What happened?</h2>

          <div className="grid grid-cols-2 gap-3">
            {SYMPTOMS.map(({ id, label, description, icon: Icon }, i) => (
              <button
                key={id}
                type="button"
                autoFocus={i === 0}
                aria-pressed={symptom === id}
                onClick={() => setSymptom(id)}
                className={`cursor-pointer space-y-1.5 rounded-xl border p-3 text-left transition active:scale-[0.98] ${
                  symptom === id ? 'border-accent-orange bg-accent-orange/15' : 'border-slate-700 bg-slate-950/40 hover:border-slate-500'
                }`}
              >
                <Icon size={20} className={symptom === id ? 'text-accent-orange' : 'text-slate-300'} />
                <span className="block text-sm font-semibold text-slate-100">{label}</span>
                <span className="block text-xs text-slate-400">{description}</span>
              </button>
            ))}
          </div>

          {symptom && (
            <fieldset className="space-y-3">
              <legend className="mb-3 text-base font-bold">Choose a garage</legend>
              {options.length === 0 && (
                <p className="rounded-xl border border-slate-700 bg-slate-950/40 p-4 text-sm text-slate-300">
                  No open garage covers this place right now. Go back and check that the pin is in the right spot, or try again soon.
                </p>
              )}
              {options.map(({ garage, id, distanceKm, full }) => {
                const rating = ratings.get(id);
                const isSelected = selected?.id === id;
                return (
                  <label
                    key={id}
                    className={`flex items-start justify-between gap-3 rounded-2xl border p-4 ${
                      full
                        ? 'cursor-not-allowed border-slate-800 opacity-60'
                        : isSelected
                          ? 'cursor-pointer border-emerald-500 bg-emerald-950/30'
                          : 'cursor-pointer border-slate-700 bg-slate-950/40 hover:border-slate-500'
                    }`}
                  >
                    <input
                      type="radio"
                      name="garage"
                      disabled={full}
                      checked={isSelected}
                      onChange={() => setChosenId(id)}
                      className="mt-1 accent-emerald-500"
                    />
                    <span className="min-w-0 flex-grow space-y-1">
                      <span className="block truncate text-sm font-semibold text-slate-100">{garage.businessName}</span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                        <span className="inline-flex items-center gap-1"><Navigation size={12} /> {distanceKm} km</span>
                        <span className="inline-flex items-center gap-1"><Clock size={12} /> about {estimateMinutes(distanceKm)} min</span>
                        <span className="inline-flex items-center gap-1">
                          <Star size={12} className="text-amber-400" />
                          {rating ? `${rating.average.toFixed(1)} (${rating.count})` : 'No reviews yet'}
                        </span>
                      </span>
                      {full && <span className="block text-xs font-semibold text-amber-300">Full right now</span>}
                    </span>
                    {prices && (
                      <strong className="shrink-0 text-sm text-emerald-300">LKR {quotePrice(distanceKm, prices).total.toLocaleString()}</strong>
                    )}
                  </label>
                );
              })}
              {selected && prices && (
                <p className="text-xs text-slate-400">
                  Total = LKR {prices.flatRate.toLocaleString()} arrival + LKR {quotePrice(selected.distanceKm, prices).distanceFee.toLocaleString()} distance
                  + LKR {prices.platformFee.toLocaleString()} platform fee.
                </p>
              )}
            </fieldset>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-200">{error}</p>
          )}
        </div>

        <div className="flex gap-3 border-t border-slate-800 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onBack}
            disabled={busy}
            className="min-h-12 flex-1 cursor-pointer rounded-xl border border-slate-700 text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!symptom || !selected || !prices || busy}
            className="flex min-h-12 flex-[2] cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent-orange px-3 text-sm font-bold text-slate-950 transition hover:bg-orange-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400"
          >
            {busy ? 'Sending...' : <><CheckCircle2 size={18} /> Send request</>}
          </button>
        </div>
      </motion.section>
    </>
  );
}
