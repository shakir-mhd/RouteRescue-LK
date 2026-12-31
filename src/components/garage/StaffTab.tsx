'use client';

import React, { useState } from 'react';
import { Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import { Field, Message, Modal, SelectField, cardClass, primaryClass, secondaryClass } from '@/components/ui';
import type { Employee } from '@/utils/store';
import { addStaff, deleteStaff, friendlyError, updateStaff } from '@/utils/secureApi';

const ROLES = ['Lead Mechanic', 'General Mechanic', 'Engine Technician', 'Auto Electrician', 'Tire & Recovery Specialist', 'Flatbed Driver'];

function StaffDialog({ person, onSaved, onClose }: { person: Employee | null; onSaved: () => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(person?.name || '');
  const [phone, setPhone] = useState(person?.phone || '');
  const [role, setRole] = useState(person?.role || ROLES[1]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (person) await updateStaff(String(person.id), { name, phone, role });
      else await addStaff({ name, phone, role });
      await onSaved();
      onClose();
    } catch (err) {
      setError(friendlyError(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={person ? 'Edit staff member' : 'Add a staff member'} onClose={onClose} busy={busy}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Mobile number" hint="The driver sees this when the mechanic is on the way" type="tel" placeholder="077 123 4567" required value={phone} onChange={(e) => setPhone(e.target.value)} />
        <SelectField label="Job" value={role} onChange={(e) => setRole(e.target.value)}>
          {(ROLES.includes(role) ? ROLES : [role, ...ROLES]).map((r) => <option key={r} value={r}>{r}</option>)}
        </SelectField>
        {error && <Message kind="error">{error}</Message>}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={`${secondaryClass} flex-1`}>Cancel</button>
          <button type="submit" disabled={busy} className={`${primaryClass} flex-1`}>{busy ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function StaffTab({ staff, onChanged }: { staff: Employee[]; onChanged: () => Promise<void> }) {
  const [editing, setEditing] = useState<Employee | 'new' | null>(null);
  const [removing, setRemoving] = useState<Employee | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleRemove = async () => {
    if (!removing) return;
    setBusy(true);
    setError('');
    try {
      await deleteStaff(String(removing.id));
      await onChanged();
    } catch (err) {
      setError(friendlyError(err));
    }
    setBusy(false);
    setRemoving(null);
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Staff ({staff.length})</h2>
        <button type="button" onClick={() => setEditing('new')} className={primaryClass}><Plus size={16} /> Add staff</button>
      </div>
      {error && <Message kind="error">{error}</Message>}
      {staff.length === 0 && (
        <p className={`${cardClass} p-6 text-center text-sm text-slate-400`}>Add at least one mechanic, so you can accept requests.</p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {staff.map((s) => (
          <li key={s.id} className={`${cardClass} flex items-center justify-between gap-3 p-4`}>
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold">{s.name}</h3>
              <p className="text-sm text-slate-400">{s.role}</p>
              <a href={`tel:${s.phone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm text-cyan-300 hover:underline"><Phone size={14} /> {s.phone}</a>
            </div>
            <div className="flex shrink-0">
              <button type="button" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)} className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-slate-300 hover:bg-slate-800"><Pencil size={18} /></button>
              <button type="button" aria-label={`Remove ${s.name}`} onClick={() => setRemoving(s)} className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-red-300 hover:bg-red-950/50"><Trash2 size={18} /></button>
            </div>
          </li>
        ))}
      </ul>

      {editing && <StaffDialog person={editing === 'new' ? null : editing} onSaved={onChanged} onClose={() => setEditing(null)} />}
      {removing && (
        <Modal title={`Remove ${removing.name}?`} onClose={() => setRemoving(null)} busy={busy}>
          <p className="mb-5 text-sm text-slate-300">They will no longer appear when you accept a request. Old jobs keep their name.</p>
          <div className="flex gap-3">
            <button type="button" onClick={() => setRemoving(null)} disabled={busy} className={`${secondaryClass} flex-1`}>Keep</button>
            <button type="button" onClick={handleRemove} disabled={busy} className="min-h-11 flex-1 cursor-pointer rounded-xl bg-red-600 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-60">
              {busy ? 'Removing...' : 'Remove'}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
