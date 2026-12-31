'use client';

import React, { useState } from 'react';
import { ChevronRight, MapPin, Search } from 'lucide-react';
import { Message, Modal, SelectField, cardClass, dangerClass, primaryClass, secondaryClass } from '@/components/ui';
import type { FeedbackItem, Mechanic, SubscriptionPlan } from '@/utils/store';
import { adminDecideLocation, adminDeleteGarage, adminUpdateGarage, friendlyError, isClosed, type SecureIncident } from '@/utils/secureApi';
import type { GarageFilter } from './AdminDashboard';

const FILTERS: [GarageFilter, string][] = [
  ['All', 'All'],
  ['Pending', 'Waiting'],
  ['Moving', 'Moving'],
  ['Approved', 'Active'],
  ['Paused', 'Paused'],
  ['Rejected', 'Rejected'],
];

const matches = (g: Mechanic, filter: GarageFilter) =>
  filter === 'All' ||
  (filter === 'Moving' ? !!g.pendingLocation : filter === 'Paused' ? g.status === 'Blocked' || g.status === 'Revoked' : g.status === filter);

const STATUS: Record<Mechanic['status'], [string, string]> = {
  Pending: ['Waiting', 'border-amber-500/40 bg-amber-500/10 text-amber-200'],
  Approved: ['Active', 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'],
  Blocked: ['Paused', 'border-red-500/40 bg-red-500/10 text-red-300'],
  Revoked: ['Paused', 'border-red-500/40 bg-red-500/10 text-red-300'],
  Rejected: ['Rejected', 'border-slate-600 bg-slate-800 text-slate-300'],
};

const StatusBadge = ({ status }: { status: Mechanic['status'] }) => (
  <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${STATUS[status][1]}`}>{STATUS[status][0]}</span>
);

const mapLink = (lat: number, lng: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

interface GarageDialogProps {
  garage: Mechanic;
  plans: SubscriptionPlan[];
  requests: SecureIncident[];
  reviews: FeedbackItem[];
  onChanged: () => Promise<void>;
  onClose: () => void;
}

function GarageDialog({ garage, plans, requests, reviews, onChanged, onClose }: GarageDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<'reject' | 'pause' | 'delete' | null>(null);
  const [tier, setTier] = useState(garage.tier);

  const id = String(garage.id);
  const jobs = requests.filter((r) => r.mechanicId === garage.id);
  const liveJobs = jobs.filter((r) => !isClosed(r.status)).length;
  const mine = reviews.filter((r) => r.mechanicId === garage.id);
  const rating = mine.length ? `${(mine.reduce((s, r) => s + r.rating, 0) / mine.length).toFixed(1)} (${mine.length})` : 'No reviews yet';
  const move = garage.pendingLocation;
  const samePlan = tier.toLowerCase() === garage.tier.toLowerCase();

  const run = async (work: () => Promise<void>, close = false) => {
    setBusy(true);
    setError('');
    try {
      await work();
      await onChanged();
      if (close) return onClose();
    } catch (err) {
      setError(friendlyError(err));
    }
    setConfirm(null);
    setBusy(false);
  };

  const setStatus = (status: Mechanic['status']) => run(() => adminUpdateGarage(id, { status }));

  const handlePlan = () => {
    const plan = plans.find((p) => p.name === tier);
    if (plan) run(() => adminUpdateGarage(id, { tier: plan.name, radius: plan.radius, maxCapacity: plan.maxCapacity }));
  };

  const details = [
    ['Owner', garage.name],
    ['NIC', garage.nic],
    ['Phone', garage.phone],
    ['Email', garage.email],
    ['Region', garage.city],
    ['Covers', `${garage.radius} km, ${garage.maxCapacity} jobs at once`],
    ['Staff', String(garage.employees.length)],
    ['Jobs', `${jobs.filter((j) => j.status === 'Resolved').length} finished, ${liveJobs} live`],
    ['Rating', rating],
  ];

  const questions = {
    reject: { text: 'This garage will not appear to drivers. You can still approve it later.', label: 'Reject garage', go: () => setStatus('Rejected') },
    pause: {
      text: `Drivers will no longer see this garage.${liveJobs ? ` It still has ${liveJobs} live ${liveJobs === 1 ? 'job' : 'jobs'}, so call the garage first.` : ''}`,
      label: 'Pause garage',
      go: () => setStatus('Blocked'),
    },
    delete: { text: 'This deletes the garage and its staff list forever. You cannot undo it.', label: 'Delete forever', go: () => run(() => adminDeleteGarage(id), true) },
  };

  return (
    <Modal title={garage.businessName} onClose={onClose} busy={busy}>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <StatusBadge status={garage.status} />
          <a href={mapLink(garage.lat, garage.lng)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-cyan-300 hover:underline">
            <MapPin size={16} /> See on Google Maps
          </a>
        </div>

        <dl className="space-y-2 text-sm">
          {details.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-slate-400">{label}</dt>
              <dd className="min-w-0 break-words text-right">{value}</dd>
            </div>
          ))}
        </dl>

        {move && (
          <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-100">
            <p>
              Wants to move from <strong>{garage.city}</strong> to <strong>{move.city}</strong>.{' '}
              <a href={mapLink(move.lat, move.lng)} target="_blank" rel="noopener noreferrer" className="font-semibold text-cyan-300 hover:underline">See the new place</a>
            </p>
            <div className="flex gap-3">
              <button type="button" disabled={busy} onClick={() => run(() => adminDecideLocation(id, move, false))} className={`${secondaryClass} flex-1`}>Refuse</button>
              <button type="button" disabled={busy} onClick={() => run(() => adminDecideLocation(id, move, true))} className={`${primaryClass} flex-1`}>Allow move</button>
            </div>
          </div>
        )}

        <div className="flex items-end gap-3">
          <div className="flex-grow">
            <SelectField label="Plan" value={tier} onChange={(e) => setTier(e.target.value)}>
              {!plans.some((p) => p.name === tier) && <option value={tier}>{tier}</option>}
              {plans.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
            </SelectField>
          </div>
          <button type="button" disabled={busy || samePlan} onClick={handlePlan} className={`${secondaryClass} min-h-12`}>Save plan</button>
        </div>

        {error && <Message kind="error">{error}</Message>}

        {confirm ? (
          <div className="space-y-3 rounded-xl border border-red-500/40 bg-red-950/30 p-4">
            <p className="text-sm text-red-100">{questions[confirm].text}</p>
            <div className="flex gap-3">
              <button type="button" disabled={busy} onClick={() => setConfirm(null)} className={`${secondaryClass} flex-1`}>Go back</button>
              <button type="button" disabled={busy} onClick={questions[confirm].go} className="min-h-11 flex-1 cursor-pointer rounded-xl bg-red-600 px-3 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-60">
                {busy ? 'Please wait...' : questions[confirm].label}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {garage.status === 'Pending' && <button type="button" disabled={busy} onClick={() => setConfirm('reject')} className={`${dangerClass} flex-1`}>Reject</button>}
            {garage.status === 'Approved' ? (
              <button type="button" disabled={busy} onClick={() => setConfirm('pause')} className={`${dangerClass} flex-1`}>Pause garage</button>
            ) : (
              <button type="button" disabled={busy} onClick={() => setStatus('Approved')} className={`${primaryClass} flex-1`}>
                {busy ? 'Please wait...' : garage.status === 'Blocked' || garage.status === 'Revoked' ? 'Restore garage' : 'Approve garage'}
              </button>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
          {jobs.length === 0 ? (
            <button type="button" disabled={busy} onClick={() => setConfirm('delete')} className="min-h-11 cursor-pointer text-sm font-semibold text-red-300 hover:underline">Delete garage</button>
          ) : (
            <p className="text-xs text-slate-400">A garage with jobs can be paused, not deleted, so its history stays.</p>
          )}
          <button type="button" disabled={busy} onClick={onClose} className={secondaryClass}>Close</button>
        </div>
      </div>
    </Modal>
  );
}

interface GaragesTabProps extends Omit<GarageDialogProps, 'garage' | 'onClose'> {
  garages: Mechanic[];
  loaded: boolean;
  filter: GarageFilter;
  onFilter: (filter: GarageFilter) => void;
}

export default function GaragesTab({ garages, loaded, filter, onFilter, ...rest }: GaragesTabProps) {
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | number | null>(null);
  const open = garages.find((g) => g.id === openId);
  const query = search.trim().toLowerCase();
  const shown = garages.filter(
    (g) => matches(g, filter) && (!query || `${g.businessName} ${g.name} ${g.phone} ${g.email} ${g.nic} ${g.city}`.toLowerCase().includes(query))
  );

  return (
    <section className="space-y-5">
      <h2 className="text-lg font-bold">Garages</h2>
      <label className="relative block">
        <span className="sr-only">Search garages</span>
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, email or NIC"
          className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3 text-base placeholder:text-slate-500 focus:border-accent-orange focus:outline-none"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => onFilter(value)}
            className={`min-h-11 cursor-pointer rounded-xl border px-4 text-sm font-semibold ${
              filter === value ? 'border-accent-orange bg-accent-orange text-slate-950' : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {label} ({garages.filter((g) => matches(g, value)).length})
          </button>
        ))}
      </div>

      {shown.length === 0 && (
        <p className={`${cardClass} p-6 text-center text-sm text-slate-400`}>{loaded ? 'No garages here.' : 'Loading...'}</p>
      )}
      <ul className="grid gap-3 lg:grid-cols-2">
        {shown.map((g) => (
          <li key={g.id} className="min-w-0">
            <button
              type="button"
              onClick={() => setOpenId(g.id)}
              className={`${cardClass} flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-left transition hover:border-slate-600`}
            >
              <span className="min-w-0">
                <span className="block truncate text-base font-semibold">{g.businessName}</span>
                <span className="block truncate text-sm text-slate-400">{g.name} · {g.city} · {g.tier}</span>
                {g.pendingLocation && <span className="block text-sm font-semibold text-amber-300">Wants to change location</span>}
              </span>
              <span className="flex shrink-0 items-center gap-2"><StatusBadge status={g.status} /><ChevronRight size={18} className="text-slate-500" /></span>
            </button>
          </li>
        ))}
      </ul>
      {open && <GarageDialog key={open.id} garage={open} {...rest} onClose={() => setOpenId(null)} />}
    </section>
  );
}
