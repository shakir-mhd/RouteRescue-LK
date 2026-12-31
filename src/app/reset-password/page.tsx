'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { CircleCheck, KeyRound } from 'lucide-react';
import { Field, Message, primaryClass } from '@/components/ui';
import { friendlyError, signOut, updatePassword, useAccount, type AccountRole } from '@/utils/secureApi';

const LOGIN: Record<AccountRole, string> = { driver: '/motorist', garage: '/mechanic', admin: '/admin' };

// Supabase puts the reason in the address when an email link is old or was already used
const noChanges = () => () => {};
const linkFailed = () => window.location.hash.includes('error');

export default function ResetPasswordPage() {
  const { account, loading } = useAccount();
  const badLink = useSyncExternalStore(noChanges, linkFailed, () => false);
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loginPage, setLoginPage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Use at least 8 characters.');
    if (password !== repeat) return setError('The two passwords do not match.');
    setSaving(true);
    try {
      await updatePassword(password);
      setLoginPage(account?.role ? LOGIN[account.role] : '/');
      await signOut();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-950 p-4 text-slate-100">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
        {loginPage ? (
          <div role="status" className="space-y-4 text-center">
            <CircleCheck size={44} className="mx-auto text-emerald-400" />
            <h1 className="text-2xl font-bold">Password changed</h1>
            <p className="text-sm text-slate-300">Use your new password the next time you log in.</p>
            <Link href={loginPage} className={`${primaryClass} w-full`}>Go to login</Link>
          </div>
        ) : loading ? (
          <p role="status" className="py-8 text-center text-sm text-slate-400">Checking your link...</p>
        ) : badLink || !account ? (
          <div className="space-y-4 text-center">
            <h1 className="text-2xl font-bold">This link does not work</h1>
            <p role="alert" className="text-sm leading-relaxed text-slate-300">
              It has expired or was already used. Go to your login page and press &quot;Forgot password?&quot; to get a new link.
            </p>
            <div className="flex flex-col gap-3">
              <Link href="/motorist" className={`${primaryClass} w-full`}>Driver login</Link>
              <Link href="/mechanic" className={`${primaryClass} w-full`}>Garage login</Link>
              <Link href="/admin" className="min-h-11 pt-2 text-sm font-semibold text-slate-400 hover:text-slate-200">Admin login</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="text-center">
              <KeyRound size={40} className="mx-auto mb-3 text-accent-orange" />
              <h1 className="text-2xl font-bold">Choose a new password</h1>
              <p className="mt-1 break-words text-sm text-slate-400">For {account.email}</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="New password" hint="At least 8 characters" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              <Field label="Repeat new password" type="password" autoComplete="new-password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
              {error && <Message kind="error">{error}</Message>}
              <button type="submit" disabled={saving} className={`${primaryClass} min-h-12 w-full`}>{saving ? 'Saving...' : 'Save new password'}</button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
