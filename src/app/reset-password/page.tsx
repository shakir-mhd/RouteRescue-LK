'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { friendlyError, signOut, updatePassword, useAccount } from '@/utils/secureApi';

export default function ResetPasswordPage() {
  const { account, loading } = useAccount();
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Use at least 8 characters.');
    if (password !== repeat) return setError('The two passwords do not match.');
    setSaving(true);
    try {
      await updatePassword(password);
      await signOut();
      setDone(true);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-amber-500';

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h1 className="text-xl font-bold text-center">Choose a new password</h1>

        {done ? (
          <p role="status" className="text-sm text-emerald-400 text-center">Password changed. You can now log in.</p>
        ) : loading ? (
          <p className="text-sm text-slate-400 text-center">Checking your link...</p>
        ) : !account ? (
          <p role="alert" className="text-sm text-red-300 text-center">
            This link has expired or was already used. Please ask for a new one from the login page.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-xs text-slate-400 space-y-1">
              <span>New password (at least 8 characters)</span>
              <input type="password" autoComplete="new-password" required value={password}
                onChange={(e) => setPassword(e.target.value)} className={inputClass} />
            </label>
            <label className="block text-xs text-slate-400 space-y-1">
              <span>Repeat new password</span>
              <input type="password" autoComplete="new-password" required value={repeat}
                onChange={(e) => setRepeat(e.target.value)} className={inputClass} />
            </label>
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            <button type="submit" disabled={saving}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-bold disabled:opacity-50">
              {saving ? 'Saving...' : 'Save new password'}
            </button>
          </form>
        )}

        <div className="flex justify-center gap-6 text-sm text-amber-400">
          <Link href="/motorist">Driver login</Link>
          <Link href="/mechanic">Garage login</Link>
        </div>
      </div>
    </main>
  );
}
