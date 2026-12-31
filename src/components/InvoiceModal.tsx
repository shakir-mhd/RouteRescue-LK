'use client';

import React from 'react';
import { CheckCircle2, Download, Star, XCircle } from 'lucide-react';
import type { Mechanic } from '../utils/store';
import { generateIncidentInvoicePDF } from '../utils/pdfGenerator';
import { priceLines, type SecureIncident } from '../utils/secureApi';
import { Modal, primaryClass, secondaryClass } from './ui';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  incident: SecureIncident | null;
  mechanic?: Mechanic;
  onOpenFeedback?: () => void;
}

export default function InvoiceModal({ isOpen, onClose, incident, mechanic, onOpenFeedback }: InvoiceModalProps) {
  if (!isOpen || !incident) return null;

  const price = priceLines(incident);
  const finished = incident.status === 'Resolved';
  const details = [
    ['Problem', incident.category],
    ['Date', new Date(incident.timestamp).toLocaleString('en-LK', { dateStyle: 'medium', timeStyle: 'short' })],
    ['Garage', mechanic?.businessName || 'Garage'],
    ['Mechanic', incident.assignedEmployee?.name || 'Not recorded'],
  ];
  const lines: [string, string, number][] = [
    ['Arrival fee', 'Fixed fee for the garage to come to you', price.flatFee],
    ['Distance fee', `${incident.distanceKm} km${price.perKmRate ? ` at LKR ${price.perKmRate} per km` : ''}`, price.distanceFee],
    ['Platform fee', 'RouteRescue LK booking service', price.platformFee],
  ];

  return (
    <Modal title="Breakdown Repair Invoice" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className={`inline-flex items-center gap-2 font-semibold ${finished ? 'text-emerald-300' : 'text-red-300'}`}>
            {finished ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            {finished ? 'Job completed' : `Job not completed (${incident.status})`}
          </span>
          <span className="font-mono text-xs text-slate-400">#INV-{incident.id.slice(-6).toUpperCase()}</span>
        </div>

        <dl className="space-y-1.5 border-t border-slate-800 pt-4 text-sm">
          {details.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-slate-400">{label}</dt>
              <dd className="min-w-0 break-words text-right text-slate-100">{value}</dd>
            </div>
          ))}
        </dl>

        <ul className="space-y-3 border-t border-slate-800 pt-4 text-sm">
          {lines.map(([label, note, amount]) => (
            <li key={label} className="flex items-start justify-between gap-4">
              <span>
                <span className="block font-semibold text-slate-100">{label}</span>
                <span className="block text-xs text-slate-400">{note}</span>
              </span>
              <span className="shrink-0 tabular-nums">LKR {amount.toLocaleString()}</span>
            </li>
          ))}
        </ul>

        <p className="flex items-center justify-between border-t border-slate-700 pt-4 text-lg font-bold">
          Total <span className="tabular-nums text-accent-orange">LKR {price.total.toLocaleString()}</span>
        </p>

        <div className="flex flex-col gap-3">
          <button type="button" onClick={() => generateIncidentInvoicePDF(incident, mechanic)} className={primaryClass}>
            <Download size={16} /> Download Invoice (PDF)
          </button>
          <div className="flex gap-3">
            {onOpenFeedback && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFeedback();
                }}
                className={`${secondaryClass} flex-1`}
              >
                <Star size={16} className="text-amber-400" /> Rate this garage
              </button>
            )}
            <button type="button" onClick={onClose} className={`${secondaryClass} flex-1`}>Close</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
