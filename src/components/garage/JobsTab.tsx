'use client';

import React, { useState } from 'react';
import { CheckCircle2, Clock, MapPin, MessageCircle, Navigation, Phone, Wrench } from 'lucide-react';
import ReasonDialog from '@/components/ReasonDialog';
import { Message, cardClass, dangerClass, primaryClass, secondaryClass } from '@/components/ui';
import type { Incident, Mechanic } from '@/utils/store';
import { friendlyError, garageShare, updateRequestStatus, type SecureIncident } from '@/utils/secureApi';

const mapsLink = (job: SecureIncident) => `https://www.google.com/maps/dir/?api=1&destination=${job.lat},${job.lng}`;

// Opens WhatsApp with the job details ready, so the garage can send them to its mechanic
function whatsappLink(job: SecureIncident) {
  const text = [
    `RouteRescue LK job: ${job.category}`,
    `Driver: ${job.driverName} (${job.driverPhone})`,
    `Distance: ${job.distanceKm} km`,
    `Directions: ${mapsLink(job)}`,
  ].join('\n');
  return `https://wa.me/${job.assignedEmployee?.phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

const timeAgo = (iso: string) => {
  const minutes = Math.max(0, Math.round((new Date().getTime() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'just now';
  return minutes < 60 ? `${minutes} min ago` : new Date(iso).toLocaleString('en-LK', { dateStyle: 'medium', timeStyle: 'short' });
};

function JobDetails({ job }: { job: SecureIncident }) {
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-bold">{job.category}</h3>
        <div className="shrink-0 text-right">
          <strong className="block text-base text-emerald-300">LKR {garageShare(job).toLocaleString()}</strong>
          <span className="text-xs text-slate-400">you earn</span>
        </div>
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-300">
        <span className="inline-flex items-center gap-1.5"><MapPin size={14} /> {job.distanceKm} km away</span>
        <span className="inline-flex items-center gap-1.5"><Clock size={14} /> {timeAgo(job.timestamp)}</span>
      </p>
      <p className="text-sm text-slate-300">
        Driver: <strong className="text-slate-100">{job.driverName}</strong>
      </p>
    </div>
  );
}

interface JobsTabProps {
  garage: Mechanic;
  jobs: SecureIncident[];
  loaded: boolean;
  onChanged: () => Promise<void>;
}

export default function JobsTab({ garage, jobs, loaded, onChanged }: JobsTabProps) {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [closing, setClosing] = useState<SecureIncident | null>(null);

  const incoming = jobs.filter((j) => j.status === 'Request Sent').reverse(); // the longest wait comes first
  const active = jobs.filter((j) => j.status === 'Mechanic Assigned' || j.status === 'Mechanic En Route' || j.status === 'On-Site Repair');
  const busyStaff = new Set(active.map((j) => String(j.assignedEmployee?.id)));
  const firstFree = garage.employees.find((s) => !busyStaff.has(String(s.id))) || garage.employees[0];

  const change = async (job: SecureIncident, status: Incident['status'], extra?: Parameters<typeof updateRequestStatus>[2]) => {
    setBusyId(job.id);
    setError('');
    try {
      await updateRequestStatus(job.id, status, extra);
    } catch (err) {
      setError(friendlyError(err));
    }
    await onChanged();
    setBusyId('');
    setClosing(null);
  };

  return (
    <div className="space-y-8">
      {error && <Message kind="error">{error}</Message>}

      <section className="space-y-3">
        <h2 className="text-lg font-bold">New requests {incoming.length > 0 && `(${incoming.length})`}</h2>
        {incoming.length === 0 && (
          <p className={`${cardClass} p-6 text-center text-sm text-slate-400`}>
            {!loaded
              ? 'Loading...'
              : garage.isOpen
                ? 'No new requests. Keep this page open and it will beep when one arrives.'
                : 'Your garage is closed, so drivers cannot send you requests.'}
          </p>
        )}
        <div className="grid gap-4 lg:grid-cols-2">
          {incoming.map((job) => {
            const staff = garage.employees.find((s) => String(s.id) === chosen[job.id]) || firstFree;
            return (
              <article key={job.id} className="space-y-4 rounded-2xl border border-accent-orange/60 bg-accent-orange/5 p-5">
                <JobDetails job={job} />
                {staff ? (
                  <label className="block space-y-1.5">
                    <span className="block text-sm font-medium text-slate-300">Send this mechanic</span>
                    <select
                      value={String(staff.id)}
                      onChange={(e) => setChosen({ ...chosen, [job.id]: e.target.value })}
                      className="w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-base focus:border-accent-orange focus:outline-none"
                    >
                      {garage.employees.map((s) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.name} ({s.role}){busyStaff.has(String(s.id)) ? ' - on a job' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p className="text-sm text-amber-200">Add a mechanic in the Staff page before you accept.</p>
                )}
                <div className="flex gap-3">
                  <button type="button" disabled={!!busyId} onClick={() => setClosing(job)} className={`${dangerClass} flex-1`}>Decline</button>
                  <button
                    type="button"
                    disabled={!staff || !!busyId}
                    onClick={() => change(job, 'Mechanic En Route', { assignedEmployee: staff })}
                    className={`${primaryClass} flex-[2]`}
                  >
                    <CheckCircle2 size={18} /> {busyId === job.id ? 'Please wait...' : 'Accept and send'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Jobs in progress {active.length > 0 && `(${active.length})`}</h2>
        {loaded && active.length === 0 && (
          <p className={`${cardClass} p-6 text-center text-sm text-slate-400`}>No jobs in progress.</p>
        )}
        <div className="grid gap-4 lg:grid-cols-2">
          {active.map((job) => (
            <article key={job.id} className={`${cardClass} space-y-4 p-5`}>
              <p className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-3 py-1 text-sm font-semibold text-cyan-200">
                {job.status === 'On-Site Repair' ? <><Wrench size={14} /> Repairing</> : <><Navigation size={14} /> On the way</>}
              </p>
              <JobDetails job={job} />
              {job.assignedEmployee && (
                <p className="text-sm text-slate-300">
                  Mechanic: <strong className="text-slate-100">{job.assignedEmployee.name}</strong>
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <a href={`tel:${job.driverPhone}`} className={secondaryClass}><Phone size={16} /> Call driver</a>
                <a href={mapsLink(job)} target="_blank" rel="noopener noreferrer" className={secondaryClass}><Navigation size={16} /> Directions</a>
                {job.assignedEmployee && (
                  <a href={whatsappLink(job)} target="_blank" rel="noopener noreferrer" className={secondaryClass}>
                    <MessageCircle size={16} /> WhatsApp to mechanic
                  </a>
                )}
              </div>
              <div className="flex gap-3 border-t border-slate-800 pt-4">
                <button type="button" disabled={!!busyId} onClick={() => setClosing(job)} className={`${dangerClass} flex-1`}>Cancel job</button>
                <button
                  type="button"
                  disabled={!!busyId}
                  onClick={() => change(job, job.status === 'On-Site Repair' ? 'Resolved' : job.status === 'Mechanic Assigned' ? 'Mechanic En Route' : 'On-Site Repair')}
                  className={`${primaryClass} flex-[2]`}
                >
                  {busyId === job.id
                    ? 'Please wait...'
                    : job.status === 'On-Site Repair' ? 'Job finished' : job.status === 'Mechanic Assigned' ? 'Mechanic is leaving' : 'Mechanic arrived'}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {closing && (
        <ReasonDialog
          title={closing.status === 'Request Sent' ? 'Decline this request?' : 'Cancel this job?'}
          description="The driver will see your reason and can choose another garage."
          reasons={['No mechanic is free', 'We do not repair this problem', 'We cannot reach this place']}
          confirmLabel={closing.status === 'Request Sent' ? 'Decline' : 'Cancel job'}
          onConfirm={(reason) => change(closing, 'Cancelled', { cancellationReason: reason })}
          onClose={() => setClosing(null)}
        />
      )}
    </div>
  );
}
