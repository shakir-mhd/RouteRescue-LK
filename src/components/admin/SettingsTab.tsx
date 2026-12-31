'use client';

import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import PasswordForm from '@/components/PasswordForm';
import { Field, Message, Modal, cardClass, inputClass, primaryClass, secondaryClass } from '@/components/ui';
import type { Mechanic, SubscriptionPlan } from '@/utils/store';
import { adminDeletePlan, adminSavePlan, adminSaveSettings, friendlyError, quotePrice, type PriceSettings } from '@/utils/secureApi';

function PriceForm({ prices, onChanged }: { prices: PriceSettings; onChanged: () => Promise<void> }) {
  const [flatRate, setFlatRate] = useState(String(prices.flatRate));
  const [perKmRate, setPerKmRate] = useState(String(prices.perKmRate));
  const [platformFee, setPlatformFee] = useState(String(prices.platformFee));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const next = { flatRate: Number(flatRate), perKmRate: Number(perKmRate), platformFee: Number(platformFee) };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminSaveSettings(next);
      await onChanged();
      setResult({ kind: 'success', text: 'Saved. New requests use these prices. Old invoices do not change.' });
    } catch (err) {
      setResult({ kind: 'error', text: friendlyError(err) });
    }
    setBusy(false);
  };

  const number = { type: 'number', min: 0, max: 100000, step: 1, required: true } as const;
  return (
    <form onSubmit={handleSubmit} className={`${cardClass} space-y-4 p-5`}>
      <h3 className="text-base font-bold">Prices for drivers</h3>
      <Field label="Arrival fee (LKR)" {...number} value={flatRate} onChange={(e) => setFlatRate(e.target.value)} />
      <Field label="Price per km (LKR)" {...number} value={perKmRate} onChange={(e) => setPerKmRate(e.target.value)} />
      <Field label="Platform fee (LKR)" {...number} value={platformFee} onChange={(e) => setPlatformFee(e.target.value)} />
      <p className="text-sm text-slate-300">
        Example: a garage 4 km away costs <strong className="text-emerald-300">LKR {quotePrice(4, next).total.toLocaleString()}</strong>.
      </p>
      {result && <Message kind={result.kind}>{result.text}</Message>}
      <button type="submit" disabled={busy} className={primaryClass}>{busy ? 'Saving...' : 'Save prices'}</button>
    </form>
  );
}

function PlanDialog({ plan, onChanged, onClose }: { plan: SubscriptionPlan | null; onChanged: () => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(plan?.name || '');
  const [price, setPrice] = useState(String(plan?.price ?? ''));
  const [radius, setRadius] = useState(String(plan?.radius ?? ''));
  const [maxCapacity, setMaxCapacity] = useState(String(plan?.maxCapacity ?? ''));
  const [features, setFeatures] = useState((plan?.features || []).join('\n'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await adminSavePlan({
        id: plan?.id || crypto.randomUUID(),
        name,
        price: Number(price),
        radius: Number(radius),
        maxCapacity: Number(maxCapacity),
        features: features.split('\n').map((f) => f.trim()).filter(Boolean),
      });
      await onChanged();
      onClose();
    } catch (err) {
      setError((err as { code?: string })?.code === '23505' ? 'A plan with this name already exists.' : friendlyError(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={plan ? `Edit ${plan.name}` : 'Add a plan'} onClose={onClose} busy={busy}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Plan name" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Price per month (LKR)" type="number" min={0} max={1000000} required value={price} onChange={(e) => setPrice(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Distance (km)" type="number" min={1} max={450} required value={radius} onChange={(e) => setRadius(e.target.value)} />
          <Field label="Jobs at once" type="number" min={1} max={100} required value={maxCapacity} onChange={(e) => setMaxCapacity(e.target.value)} />
        </div>
        <label className="block space-y-1.5">
          <span className="block text-sm font-medium text-slate-300">Benefits, one per line (optional)</span>
          <textarea rows={3} maxLength={500} value={features} onChange={(e) => setFeatures(e.target.value)} className={`${inputClass} resize-none`} />
        </label>
        {plan && <p className="text-xs text-slate-400">Garages on this plan get the new limits right away.</p>}
        {error && <Message kind="error">{error}</Message>}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={`${secondaryClass} flex-1`}>Cancel</button>
          <button type="submit" disabled={busy} className={`${primaryClass} flex-1`}>{busy ? 'Saving...' : 'Save plan'}</button>
        </div>
      </form>
    </Modal>
  );
}

interface SettingsTabProps {
  prices: PriceSettings | null;
  plans: SubscriptionPlan[];
  garages: Mechanic[];
  onPricesChanged: () => Promise<void>;
  onPlansChanged: () => Promise<void>;
}

export default function SettingsTab({ prices, plans, garages, onPricesChanged, onPlansChanged }: SettingsTabProps) {
  const [editing, setEditing] = useState<SubscriptionPlan | 'new' | null>(null);
  const [removing, setRemoving] = useState<SubscriptionPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const usedBy = (plan: SubscriptionPlan) => garages.filter((g) => g.tier.toLowerCase() === plan.name.toLowerCase()).length;

  const handleRemove = async () => {
    if (!removing) return;
    setBusy(true);
    setError('');
    try {
      await adminDeletePlan(removing.id);
      await onPlansChanged();
    } catch (err) {
      setError(friendlyError(err));
    }
    setBusy(false);
    setRemoving(null);
  };

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-bold">Settings</h2>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className={`${cardClass} space-y-4 p-5`}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold">Garage plans</h3>
            <button type="button" onClick={() => setEditing('new')} className={secondaryClass}><Plus size={16} /> Add plan</button>
          </div>
          {error && <Message kind="error">{error}</Message>}
          <ul className="divide-y divide-slate-800">
            {plans.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <h4 className="truncate font-semibold">{p.name}</h4>
                  <p className="text-sm text-slate-400">
                    LKR {p.price.toLocaleString()} per month · {p.radius} km · {p.maxCapacity} jobs at once
                  </p>
                  <p className="text-sm text-slate-400">{usedBy(p)} {usedBy(p) === 1 ? 'garage' : 'garages'}</p>
                </div>
                <div className="flex shrink-0">
                  <button type="button" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)} className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-slate-300 hover:bg-slate-800"><Pencil size={18} /></button>
                  <button type="button" aria-label={`Delete ${p.name}`} onClick={() => setRemoving(p)} className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-red-300 hover:bg-red-950/50"><Trash2 size={18} /></button>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          {prices && <PriceForm prices={prices} onChanged={onPricesChanged} />}
          <PasswordForm />
        </div>
      </div>

      {editing && <PlanDialog plan={editing === 'new' ? null : editing} onChanged={onPlansChanged} onClose={() => setEditing(null)} />}
      {removing && (
        <Modal title={`Delete the ${removing.name} plan?`} onClose={() => setRemoving(null)} busy={busy}>
          <p className="mb-5 text-sm text-slate-300">New garages will no longer be able to choose it. You cannot undo this.</p>
          <div className="flex gap-3">
            <button type="button" onClick={() => setRemoving(null)} disabled={busy} className={`${secondaryClass} flex-1`}>Keep</button>
            <button type="button" onClick={handleRemove} disabled={busy} className="min-h-11 flex-1 cursor-pointer rounded-xl bg-red-600 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-60">
              {busy ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
