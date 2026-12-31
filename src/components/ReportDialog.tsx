'use client';

import React, { useState } from 'react';
import { Download } from 'lucide-react';
import type { SecureIncident } from '@/utils/secureApi';
import { Field, Message, Modal, SelectField, primaryClass, secondaryClass } from './ui';

interface ReportDialogProps {
  requests: SecureIncident[];
  onCreate: (requests: SecureIncident[], period: string) => void;
  onClose: () => void;
}

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthName = (key: string) =>
  new Date(`${key}-01T00:00:00`).toLocaleString('en-US', { month: 'long', year: 'numeric' });

export default function ReportDialog({ requests, onCreate, onClose }: ReportDialogProps) {
  const thisMonth = monthKey(new Date());
  const months = [...new Set([thisMonth, ...requests.map((r) => monthKey(new Date(r.timestamp)))])].sort().reverse();
  const [month, setMonth] = useState(thisMonth);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');
  const custom = month === 'custom';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (custom && from > to) return setError('The first date must be before the last date.');
    if (custom) {
      const start = new Date(`${from}T00:00:00`);
      const end = new Date(`${to}T23:59:59.999`);
      onCreate(requests.filter((r) => new Date(r.timestamp) >= start && new Date(r.timestamp) <= end), `${from} to ${to}`);
    } else {
      onCreate(requests.filter((r) => monthKey(new Date(r.timestamp)) === month), monthName(month));
    }
    onClose();
  };

  return (
    <Modal title="Create a report" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <SelectField label="Period" value={month} onChange={(e) => setMonth(e.target.value)}>
          {months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
          <option value="custom">Choose dates</option>
        </SelectField>
        {custom && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="From" type="date" required value={from} onChange={(e) => setFrom(e.target.value)} />
            <Field label="To" type="date" required value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        )}
        {error && <Message kind="error">{error}</Message>}
        <p className="text-xs text-slate-400">A print window opens. Choose &quot;Save as PDF&quot; to keep the file.</p>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className={`${secondaryClass} flex-1`}>Cancel</button>
          <button type="submit" className={`${primaryClass} flex-1`}><Download size={16} /> Create PDF</button>
        </div>
      </form>
    </Modal>
  );
}
