'use client';

import React, { useEffect, useId, useRef } from 'react';

// Shared look for the driver, garage and admin screens
export const inputClass =
  'w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-slate-100 placeholder:text-slate-500 focus:border-accent-orange focus:outline-none focus:ring-2 focus:ring-accent-orange/30';
export const linkClass = 'cursor-pointer font-semibold text-amber-400 hover:underline';
export const cardClass = 'rounded-2xl border border-slate-800 bg-slate-900';
export const primaryClass =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent-orange px-4 text-sm font-bold text-slate-950 transition hover:bg-orange-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';
export const secondaryClass =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-sm font-semibold text-slate-100 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60';
export const dangerClass =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-500/40 px-4 text-sm font-semibold text-red-300 transition hover:bg-red-950/40 disabled:cursor-not-allowed disabled:opacity-60';

export function Field({ label, hint, ...props }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-slate-300">{label}</span>
      <input {...props} className={inputClass} />
      {hint && <span className="block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export function SelectField({ label, children, ...props }: { label: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-slate-300">{label}</span>
      <select {...props} className={`${inputClass} cursor-pointer`}>{children}</select>
    </label>
  );
}

export function Message({ kind, children }: { kind: 'error' | 'success'; children: React.ReactNode }) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border p-3 text-sm ${
        kind === 'error' ? 'border-red-500/40 bg-red-950/40 text-red-200' : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
      }`}
    >
      {children}
    </div>
  );
}

// Show it only while it is needed: {open && <Modal ...>...</Modal>}
export function Modal({ title, onClose, busy, children }: { title: string; onClose: () => void; busy?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.scrollTo(0, 0); // the browser may jump down to the first button
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl backdrop:bg-slate-950/80"
    >
      <h2 id={titleId} className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </dialog>
  );
}
