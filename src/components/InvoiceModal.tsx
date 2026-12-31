'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, CheckCircle2, XCircle, Wrench, Star } from 'lucide-react';
import { generateIncidentInvoicePDF } from '../utils/pdfGenerator';
import { priceLines } from '../utils/secureApi';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  incident: any;
  mechanic?: any;
  onOpenFeedback?: () => void;
}

export default function InvoiceModal({ isOpen, onClose, incident, mechanic, onOpenFeedback }: InvoiceModalProps) {
  if (!isOpen || !incident) return null;

  const incidentDate = new Date(incident.timestamp).toLocaleString('en-LK', {
    dateStyle: 'full',
    timeStyle: 'short',
  });

  const distKm = Number(incident.distanceKm) || 0;
  const price = priceLines(incident);
  const finished = incident.status === 'Resolved';

  const handleDownload = () => {
    generateIncidentInvoicePDF(incident, mechanic);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
            <div className="flex items-center gap-3">
              <div className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                <img src="/logo.png" alt="RouteRescue LK Logo" className="h-8 w-auto object-contain" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white tracking-wide">Breakdown Repair Invoice</h3>
                <span className="text-xs text-slate-400 font-mono">#INV-{String(incident.id || '').slice(-6).toUpperCase()}</span>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close invoice"
              className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-6 overflow-y-auto space-y-5 text-slate-200 text-xs">
            {/* Status Stamp */}
            <div className={`flex items-center justify-between p-3.5 rounded-2xl border ${finished ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-red-500/10 border-red-500/30 text-red-300'}`}>
              <div className="flex items-center gap-2 font-bold">
                {finished ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                <span>{finished ? 'Job completed' : `Job not completed (${incident.status})`}</span>
              </div>
            </div>

            {/* Incident Details Grid */}
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
              <div>
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1">Issue Category</span>
                <span className="font-extrabold text-orange-400 flex items-center gap-1">
                  <Wrench size={12} />
                  {incident.category}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1">Date & Time</span>
                <span className="font-semibold text-slate-300 text-xs block">{incidentDate}</span>
              </div>
              <div className="col-span-2 pt-2 border-t border-slate-800/80">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1">Garage</span>
                <span className="font-extrabold text-white text-xs">
                  {mechanic?.businessName || mechanic?.name || 'Garage'}
                </span>
                {incident.assignedEmployee?.name && (
                  <span className="text-xs text-slate-400 block mt-0.5">
                    Mechanic: <strong className="text-slate-200">{incident.assignedEmployee.name}</strong> ({incident.assignedEmployee.role})
                  </span>
                )}
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-2">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block px-1">Itemized Charges</span>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/40 overflow-hidden divide-y divide-slate-800/60">
                <div className="flex justify-between items-center p-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-200 block">Arrival fee</span>
                    <span className="text-xs text-slate-400">Fixed fee for the garage to come to you</span>
                  </div>
                  <span className="font-bold text-slate-200">LKR {price.flatFee.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center p-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-200 block">Distance fee</span>
                    <span className="text-xs text-slate-400">{distKm} km{price.perKmRate ? ` at LKR ${price.perKmRate} per km` : ''}</span>
                  </div>
                  <span className="font-bold text-slate-200">LKR {price.distanceFee.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center p-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-200 block">Platform fee</span>
                    <span className="text-xs text-slate-400">RouteRescue LK booking service</span>
                  </div>
                  <span className="font-bold text-slate-200">LKR {price.platformFee.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Grand Total Box */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-orange-500/30 flex justify-between items-center shadow-lg">
              <div>
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest block">Total</span>
              </div>
              <span className="text-xl font-black text-orange-400">
                LKR {price.total.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Action Footer */}
          <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-2 flex-wrap">
            {onOpenFeedback && (
              <button
                onClick={() => {
                  onClose();
                  onOpenFeedback();
                }}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs border border-amber-500/40 transition-all cursor-pointer"
              >
                <Star size={14} />
                <span>Rate this garage</span>
              </button>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 font-bold text-xs transition-all cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-slate-950 font-black text-xs border border-orange-400 shadow-lg shadow-orange-950/50 cursor-pointer transition-all active:scale-95"
              >
                <Download size={15} />
                <span>Download Invoice (PDF)</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
