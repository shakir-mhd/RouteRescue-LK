'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ReasonDialogProps {
  title: string;
  description: string;
  reasons: string[];
  confirmLabel: string;
  onConfirm: (reason: string) => Promise<void>;
  onClose: () => void;
}

// Asks for a reason before cancelling. Show it only while it is needed: {open && <ReasonDialog ... />}
export default function ReasonDialog({ title, description, reasons, confirmLabel, onConfirm, onClose }: ReasonDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [choice, setChoice] = useState('');
  const [other, setOther] = useState('');
  const [busy, setBusy] = useState(false);
  const reason = choice === 'Other' ? other.trim() : choice;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason) return;
    setBusy(true);
    await onConfirm(reason);
    setBusy(false);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="reason-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl backdrop:bg-slate-950/80"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <h2 id="reason-title" className="text-base font-bold">{title}</h2>
          <p className="mt-1 text-sm text-slate-400">{description}</p>
        </div>

        <fieldset className="space-y-2">
          <legend className="sr-only">Reason</legend>
          {[...reasons, 'Other'].map((r) => (
            <label
              key={r}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-slate-700 px-3 text-sm has-checked:border-accent-orange has-checked:bg-accent-orange/10"
            >
              <input
                type="radio"
                name="reason"
                value={r}
                checked={choice === r}
                onChange={() => setChoice(r)}
                className="accent-accent-orange"
              />
              {r}
            </label>
          ))}
        </fieldset>

        {choice === 'Other' && (
          <label className="block space-y-1 text-sm text-slate-300">
            <span>Tell us the reason</span>
            <textarea
              rows={2}
              maxLength={300}
              value={other}
              onChange={(e) => setOther(e.target.value)}
              className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 p-3 text-base text-slate-100 focus:border-accent-orange focus:outline-none"
            />
          </label>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="min-h-11 flex-1 cursor-pointer rounded-xl border border-slate-700 text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            Go back
          </button>
          <button
            type="submit"
            disabled={!reason || busy}
            className="min-h-11 flex-1 cursor-pointer rounded-xl bg-red-600 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
