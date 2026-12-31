'use client';

import React, { useState } from 'react';
import { Field, Message, cardClass, primaryClass, secondaryClass } from '@/components/ui';
import type { Mechanic } from '@/utils/store';
import { friendlyError, inSriLanka, requestLocationChange, updatePassword } from '@/utils/secureApi';
import LocationPicker from './LocationPicker';

type Result = { kind: 'error' | 'success'; text: string } | null;

function PasswordForm() {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setResult({ kind: 'error', text: 'Use at least 8 characters.' });
    if (password !== repeat) return setResult({ kind: 'error', text: 'The two passwords do not match.' });
    setBusy(true);
    try {
      await updatePassword(password);
      setPassword('');
      setRepeat('');
      setResult({ kind: 'success', text: 'Your password was changed.' });
    } catch (err) {
      setResult({ kind: 'error', text: friendlyError(err) });
    }
    setBusy(false);
  };

  return (
    <form onSubmit={handleSubmit} className={`${cardClass} space-y-4 p-5`}>
      <h3 className="text-base font-bold">Change password</h3>
      <Field label="New password" hint="At least 8 characters" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <Field label="Repeat new password" type="password" autoComplete="new-password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
      {result && <Message kind={result.kind}>{result.text}</Message>}
      <button type="submit" disabled={busy} className={primaryClass}>{busy ? 'Saving...' : 'Change password'}</button>
    </form>
  );
}

function LocationForm({ garage, onChanged }: { garage: Mechanic; onChanged: () => Promise<void> }) {
  const [place, setPlace] = useState({ city: garage.city, lat: garage.lat, lng: garage.lng });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = garage.pendingLocation;

  const send = async (request: Parameters<typeof requestLocationChange>[0]) => {
    setBusy(true);
    setError('');
    try {
      await requestLocationChange(request);
      await onChanged();
    } catch (err) {
      setError(friendlyError(err));
    }
    setBusy(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inSriLanka(place.lat, place.lng)) return setError('Please place the pin inside Sri Lanka.');
    if (place.city === garage.city && place.lat === garage.lat && place.lng === garage.lng) return setError('Move the pin to the new place first.');
    send({ ...place, requestedAt: new Date().toISOString() });
  };

  return (
    <div className={`${cardClass} space-y-4 p-5`}>
      <h3 className="text-base font-bold">Workshop location</h3>
      <p className="text-sm text-slate-300">Drivers see you in <strong className="text-slate-100">{garage.city}</strong>.</p>
      {pending ? (
        <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
          <p className="text-sm text-amber-100">
            You asked to move to <strong>{pending.city}</strong>. Your old location stays on the map until an admin approves it.
          </p>
          <button type="button" disabled={busy} onClick={() => send(null)} className={secondaryClass}>{busy ? 'Please wait...' : 'Cancel this change'}</button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <LocationPicker place={place} onChange={setPlace} />
          <button type="submit" disabled={busy} className={primaryClass}>{busy ? 'Sending...' : 'Ask to change location'}</button>
        </form>
      )}
      {error && <Message kind="error">{error}</Message>}
    </div>
  );
}

export default function SettingsTab({ garage, onChanged }: { garage: Mechanic; onChanged: () => Promise<void> }) {
  const details = [
    ['Garage', garage.businessName],
    ['Owner', garage.name],
    ['Phone', garage.phone],
    ['Email', garage.email],
    ['NIC', garage.nic],
    ['Plan', `${garage.tier} (${garage.radius} km, ${garage.maxCapacity} jobs at once)`],
  ];

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-bold">Settings</h2>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className={`${cardClass} p-5`}>
            <h3 className="mb-3 text-base font-bold">Your details</h3>
            <dl className="space-y-2 text-sm">
              {details.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-slate-400">{label}</dt>
                  <dd className="min-w-0 break-words text-right text-slate-100">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-slate-400">To change these details or your plan, contact the RouteRescue admin.</p>
          </div>
          <PasswordForm />
        </div>
        <LocationForm garage={garage} onChanged={onChanged} />
      </div>
    </section>
  );
}
