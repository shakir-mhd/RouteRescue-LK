'use client';

import React, { useState } from 'react';
import { Download, FileText, Search } from 'lucide-react';
import InvoiceModal from './InvoiceModal';
import ReportDialog from './ReportDialog';
import { cardClass, secondaryClass } from './ui';
import type { Mechanic } from '@/utils/store';
import { isClosed, type SecureIncident } from '@/utils/secureApi';

const FILTERS = ['All', 'Resolved', 'Cancelled'] as const;
const LABELS = { All: 'All', Resolved: 'Finished', Cancelled: 'Cancelled' };

interface RequestHistoryProps {
  requests: SecureIncident[];
  amountLabel: string;
  amount: (request: SecureIncident) => number;
  // The people line under the problem, for example the driver's name. It can be searched too.
  people: (request: SecureIncident) => string;
  cancelledBy: Record<'driver' | 'mechanic' | 'admin', string>;
  garageOf: (request: SecureIncident) => Mechanic | undefined;
  onReport: (requests: SecureIncident[], period: string) => void;
}

export default function RequestHistory({ requests, amountLabel, amount, people, cancelledBy, garageOf, onReport }: RequestHistoryProps) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const [search, setSearch] = useState('');
  const [invoiceFor, setInvoiceFor] = useState<SecureIncident | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const closed = requests.filter((j) => isClosed(j.status));
  const finished = closed.filter((j) => j.status === 'Resolved');
  const query = search.trim().toLowerCase();
  const shown = closed.filter(
    (j) =>
      (filter === 'All' || j.status === filter) &&
      (!query || `${j.id} ${j.category} ${people(j)} ${j.driverPhone} ${j.assignedEmployee?.name || ''}`.toLowerCase().includes(query))
  );

  const stats = [
    ['Finished jobs', finished.length.toLocaleString()],
    ['Cancelled', (closed.length - finished.length).toLocaleString()],
    [amountLabel, `LKR ${finished.reduce((sum, j) => sum + amount(j), 0).toLocaleString()}`],
  ];

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">History</h2>
        <button type="button" onClick={() => setReportOpen(true)} className={secondaryClass}><Download size={16} /> Report (PDF)</button>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className={`${cardClass} p-4 last:col-span-2 sm:last:col-span-1`}>
            <dt className="text-sm text-slate-400">{label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-grow">
          <span className="sr-only">Search jobs</span>
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone or problem"
            className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3 text-base placeholder:text-slate-500 focus:border-accent-orange focus:outline-none"
          />
        </label>
        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`min-h-11 flex-1 cursor-pointer rounded-xl border px-4 text-sm font-semibold ${
                filter === f ? 'border-accent-orange bg-accent-orange text-slate-950' : 'border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {LABELS[f]}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 && (
        <p className={`${cardClass} p-6 text-center text-sm text-slate-400`}>
          {closed.length === 0 ? 'Finished and cancelled jobs will show here.' : 'No jobs match your search.'}
        </p>
      )}
      <ul className="space-y-3">
        {shown.map((j) => (
          <li key={j.id} className={`${cardClass} flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4`}>
            <div className="min-w-0 flex-grow basis-56">
              <h3 className="text-base font-semibold">{j.category}</h3>
              <p className="text-sm text-slate-400">
                {people(j)} · {new Date(j.timestamp).toLocaleString('en-LK', { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
              {j.assignedEmployee && <p className="text-sm text-slate-400">Mechanic: {j.assignedEmployee.name}</p>}
              {j.status === 'Cancelled' && (
                <p className="text-sm text-slate-400">
                  Cancelled by {cancelledBy[j.cancelledBy || 'admin']}
                  {j.cancellationReason && `: ${j.cancellationReason}`}
                </p>
              )}
            </div>
            {j.status === 'Resolved' ? (
              <div className="flex items-center gap-4">
                <strong className="tabular-nums text-emerald-300">LKR {amount(j).toLocaleString()}</strong>
                <button type="button" onClick={() => setInvoiceFor(j)} className={secondaryClass}><FileText size={16} /> Invoice</button>
              </div>
            ) : (
              <span className="rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-300">Cancelled</span>
            )}
          </li>
        ))}
      </ul>

      <InvoiceModal isOpen={!!invoiceFor} onClose={() => setInvoiceFor(null)} incident={invoiceFor} mechanic={invoiceFor ? garageOf(invoiceFor) : undefined} />
      {reportOpen && (
        <ReportDialog requests={requests} onCreate={onReport} onClose={() => setReportOpen(false)} />
      )}
    </section>
  );
}
