'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Building2, Check, CheckCircle2, Clock, FileText, Navigation, Phone, Send, ShieldCheck, Star, User, Wrench, XCircle } from 'lucide-react';
import type { Mechanic } from '../utils/store';
import { priceLines, type SecureIncident } from '../utils/secureApi';
import { estimateMinutes } from './TriageDrawer';

interface LiveTrackerProps {
  request: SecureIncident | null;
  loaded: boolean;
  garage: Mechanic | undefined;
  busy: boolean;
  canRate: boolean;
  onReport: () => void;
  onCancel: () => void;
  onConfirmArrival: () => void;
  onResolve: () => void;
  onDismiss: () => void;
  onInvoice: () => void;
  onRate: () => void;
}

const STEPS = [
  { id: 'Request Sent', label: 'Request sent', description: 'Waiting for the garage to accept', icon: Send },
  { id: 'Mechanic Assigned', label: 'Accepted', description: 'The garage chose a mechanic for you', icon: User },
  { id: 'Mechanic En Route', label: 'On the way', description: 'Your mechanic is driving to you', icon: Navigation },
  { id: 'On-Site Repair', label: 'Arrived', description: 'Your vehicle is being repaired', icon: Wrench },
  { id: 'Resolved', label: 'Finished', description: 'The job is complete', icon: ShieldCheck },
];

const cardClass = 'rounded-2xl border border-slate-800 bg-slate-900 p-5';
const primaryClass =
  'flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-slate-950 transition active:scale-[0.98] disabled:opacity-60';
const secondaryClass =
  'flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-sm font-semibold text-slate-100 transition hover:bg-slate-800';

const Centered = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-full items-center justify-center px-4 pb-32 pt-20">
    <div className={`${cardClass} w-full max-w-sm space-y-4 text-center`}>{children}</div>
  </div>
);

export default function LiveTracker({
  request,
  loaded,
  garage,
  busy,
  canRate,
  onReport,
  onCancel,
  onConfirmArrival,
  onResolve,
  onDismiss,
  onInvoice,
  onRate,
}: LiveTrackerProps) {
  if (!request) {
    return (
      <Centered>
        {loaded ? (
          <>
            <ShieldCheck size={40} className="mx-auto text-emerald-400" />
            <h2 className="text-lg font-bold">No active request</h2>
            <p className="text-sm text-slate-400">If your vehicle breaks down, ask for help and follow it here.</p>
            <button type="button" onClick={onReport} className={`${primaryClass} bg-accent-orange hover:bg-orange-400`}>
              Report a breakdown
            </button>
          </>
        ) : (
          <p role="status" className="text-sm text-slate-400">Loading...</p>
        )}
      </Centered>
    );
  }

  const garageName = garage?.businessName || 'the garage';

  if (request.status === 'Cancelled') {
    return (
      <Centered>
        <XCircle size={40} className="mx-auto text-red-400" />
        <h2 className="text-lg font-bold">
          {request.cancelledBy === 'admin' ? 'RouteRescue support cancelled this request' : `Sorry, ${garageName} could not take this job`}
        </h2>
        <p className="text-sm text-slate-300">
          {request.cancellationReason ? `Reason: ${request.cancellationReason}` : 'No reason was given.'}
        </p>
        <button type="button" onClick={onDismiss} className={`${primaryClass} bg-accent-orange hover:bg-orange-400`}>
          Find another garage
        </button>
      </Centered>
    );
  }

  if (request.status === 'Resolved') {
    return (
      <Centered>
        <CheckCircle2 size={40} className="mx-auto text-emerald-400" />
        <h2 className="text-lg font-bold">Job finished</h2>
        <p className="text-sm text-slate-300">
          {garageName} finished your request. The total is <strong className="text-white">LKR {request.baseTariff.toLocaleString()}</strong>.
        </p>
        {canRate && (
          <button type="button" onClick={onRate} className={`${primaryClass} bg-amber-400 hover:bg-amber-300`}>
            <Star size={18} /> Rate this garage
          </button>
        )}
        <button type="button" onClick={onInvoice} className={secondaryClass}>
          <FileText size={18} /> View invoice
        </button>
        <button type="button" onClick={onDismiss} className="min-h-11 w-full cursor-pointer text-sm text-slate-400 hover:text-white">
          Done
        </button>
      </Centered>
    );
  }

  const stepIndex = STEPS.findIndex((s) => s.id === request.status);
  const mechanic = request.assignedEmployee;
  const contacts = [
    mechanic && { title: 'Mechanic', name: mechanic.name, note: mechanic.role, phone: mechanic.phone },
    garage && { title: 'Garage', name: garage.businessName, note: 'Ask about your request', phone: garage.phone },
  ].filter((c) => !!c);
  const price = priceLines(request);

  return (
    <div className="mx-auto w-full max-w-lg space-y-4 px-4 pb-56 pt-20 sm:pb-32">
      <section className={cardClass}>
        <p className="text-sm font-semibold text-accent-orange" role="status">{STEPS[stepIndex]?.description}</p>
        <h2 className="mt-1 text-xl font-bold">{request.category}</h2>
        <p className="mt-2 flex items-center gap-2 text-sm text-slate-300"><Building2 size={16} className="shrink-0" /> {garageName}</p>
        <p className="mt-1 flex items-center gap-2 text-sm text-slate-400">
          <Clock size={16} className="shrink-0" /> Sent at{' '}
          {new Date(request.timestamp).toLocaleTimeString('en-LK', { hour: 'numeric', minute: '2-digit' })}
        </p>
      </section>

      {contacts.length > 0 && (
        <section className="divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900 px-5">
          {contacts.map((c) => (
            <div key={c.title} className="flex items-center justify-between gap-3 py-4">
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold">{c.name}</h3>
                <p className="text-sm text-slate-400">{c.note}</p>
                <p className="text-sm text-slate-300">{c.phone}</p>
              </div>
              <a
                href={`tel:${c.phone}`}
                aria-label={`Call ${c.title.toLowerCase()}`}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 hover:bg-emerald-400"
              >
                <Phone size={16} /> Call {c.title.toLowerCase()}
              </a>
            </div>
          ))}
        </section>
      )}

      <section className={`${cardClass} space-y-2 text-sm`}>
        {stepIndex < 3 && (
          <div className="flex justify-between border-b border-slate-800 pb-2">
            <span className="text-slate-400">Usual driving time</span>
            <strong>about {estimateMinutes(request.distanceKm)} min ({request.distanceKm} km)</strong>
          </div>
        )}
        <div className="flex justify-between text-slate-300"><span>Arrival fee</span><span>LKR {price.flatFee.toLocaleString()}</span></div>
        <div className="flex justify-between text-slate-300"><span>Distance fee</span><span>LKR {price.distanceFee.toLocaleString()}</span></div>
        <div className="flex justify-between text-slate-300"><span>Platform fee</span><span>LKR {price.platformFee.toLocaleString()}</span></div>
        <div className="flex justify-between border-t border-slate-800 pt-2 text-base font-bold">
          <span>Total</span><span className="text-emerald-300">LKR {price.total.toLocaleString()}</span>
        </div>
      </section>

      <section className={cardClass}>
        <h3 className="mb-4 text-base font-bold">Progress</h3>
        <ol>
          {STEPS.map((step, i) => {
            const done = i < stepIndex;
            const current = i === stepIndex;
            const Icon = done ? Check : step.icon;
            return (
              <li key={step.id} aria-current={current ? 'step' : undefined} className="relative flex gap-4 pb-5 last:pb-0">
                {i < STEPS.length - 1 && (
                  <span className="absolute left-4 top-8 h-[calc(100%-2rem)] w-0.5 -translate-x-1/2 bg-slate-700">
                    <motion.span
                      className="block w-full bg-accent-orange"
                      initial={false}
                      animate={{ height: done ? '100%' : '0%' }}
                      transition={{ duration: 0.4 }}
                    />
                  </span>
                )}
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border ${
                    done
                      ? 'border-accent-orange bg-accent-orange text-slate-950'
                      : current
                        ? 'border-accent-orange bg-slate-950 text-accent-orange'
                        : 'border-slate-700 bg-slate-950 text-slate-500'
                  }`}
                >
                  <Icon size={16} />
                </span>
                <span>
                  <span className={`block text-sm font-semibold ${current || done ? 'text-slate-100' : 'text-slate-400'}`}>{step.label}</span>
                  <span className="block text-xs text-slate-400">{step.description}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {request.status === 'Mechanic En Route' && (
        <button type="button" disabled={busy} onClick={onConfirmArrival} className={`${primaryClass} bg-emerald-500 hover:bg-emerald-400`}>
          <CheckCircle2 size={18} /> My mechanic has arrived
        </button>
      )}
      {request.status === 'On-Site Repair' ? (
        <button type="button" disabled={busy} onClick={onResolve} className={`${primaryClass} bg-emerald-500 hover:bg-emerald-400`}>
          <ShieldCheck size={18} /> The job is finished
        </button>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-500/40 text-sm font-semibold text-red-300 hover:bg-red-950/40 disabled:opacity-60"
        >
          <XCircle size={18} /> Cancel request
        </button>
      )}
    </div>
  );
}
