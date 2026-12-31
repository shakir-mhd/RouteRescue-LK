'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, History, Search, Star, X } from 'lucide-react';
import type { SecureIncident } from '@/utils/secureApi';

const FILTERS = ['All', 'Resolved', 'Cancelled'] as const;

interface DriverHistoryProps {
  requests: SecureIncident[];
  reviewedIds: Set<string>;
  garageName: (garageId: string | number) => string;
  onClose: () => void;
  onRate: (request: SecureIncident) => void;
  onInvoice: (request: SecureIncident) => void;
}

export default function DriverHistory({ requests, reviewedIds, garageName, onClose, onRate, onInvoice }: DriverHistoryProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  const query = search.trim().toLowerCase();
  const shown = requests.filter(
    (r) =>
      (filter === 'All' || r.status === filter) &&
      (!query || `${r.id} ${r.category} ${garageName(r.mechanicId)}`.toLowerCase().includes(query))
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[2000] flex justify-end bg-slate-950/70 backdrop-blur-sm"
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-title"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 260 }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        className="flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-slate-950 shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-800 p-4">
          <h2 id="history-title" className="flex items-center gap-2 text-lg font-bold">
            <History size={20} className="text-amber-400" /> My requests
          </h2>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            aria-label="Close history"
            className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-slate-300 hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </header>

        <div className="space-y-3 border-b border-slate-800 p-4">
          <label className="relative block">
            <span className="sr-only">Search your requests</span>
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by problem or garage"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3 text-base text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
          </label>
          <div className="flex gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`min-h-10 flex-1 cursor-pointer rounded-lg border text-sm font-semibold ${
                  filter === f ? 'border-amber-400 bg-amber-500 text-slate-950' : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <ul className="flex-grow space-y-3 overflow-y-auto p-4">
          {shown.length === 0 && (
            <li className="py-16 text-center text-sm text-slate-400">
              {requests.length === 0 ? 'You have not asked for help yet. Your past requests will show here.' : 'No requests match your search.'}
            </li>
          )}
          {shown.map((r) => (
            <li key={r.id} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">{r.category}</h3>
                  <p className="text-xs text-slate-400">
                    {new Date(r.timestamp).toLocaleString('en-LK', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                    r.status === 'Resolved'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : r.status === 'Cancelled'
                        ? 'border-red-500/40 bg-red-500/10 text-red-300'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  {r.status}
                </span>
              </div>

              <p className="text-sm text-slate-300">
                {garageName(r.mechanicId)} · {r.distanceKm} km
                {r.cancellationReason && <span className="mt-1 block text-xs text-slate-400">Reason: {r.cancellationReason}</span>}
              </p>

              {r.status !== 'Cancelled' && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                  <strong className="text-sm text-amber-300">LKR {r.baseTariff.toLocaleString()}</strong>
                  {r.status === 'Resolved' && (
                    <div className="flex items-center gap-2">
                      {reviewedIds.has(r.id) ? (
                        <span className="text-xs text-slate-400">Reviewed</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRate(r)}
                          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 text-sm font-semibold text-amber-200 hover:bg-amber-500/20"
                        >
                          <Star size={14} /> Rate
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onInvoice(r)}
                        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-sm font-semibold text-slate-100 hover:bg-slate-700"
                      >
                        <FileText size={14} /> Invoice
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </motion.section>
    </motion.div>
  );
}
