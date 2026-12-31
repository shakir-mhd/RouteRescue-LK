'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { friendlyError, resendConfirmation, sendPasswordReset, signIn, type AccountRole } from '@/utils/secureApi';
import { Field, Message, linkClass } from './ui';

type Mode = 'login' | 'signup' | 'forgot';

export interface SignupForm {
  title: string;
  subtitle: string;
  // Extra boxes shown above email and password
  fields: React.ReactNode;
  submit: (email: string, password: string) => Promise<void>;
  confirmPath: '/motorist' | '/mechanic';
}

interface AuthFormProps {
  role: AccountRole;
  title: string;
  subtitle: string;
  signup?: SignupForm;
  onBusyChange: (busy: boolean) => void;
  onChecked: () => Promise<void>;
}

// When an email link has expired, Supabase sends the person back with the error in the address
function linkError(): string {
  const hash = window.location.hash;
  if (!hash.includes('error')) return '';
  return 'This email link has expired or was already used. Please log in, or ask for a new link.';
}

export default function AuthForm({ role, title: loginTitle, subtitle: loginSubtitle, signup, onBusyChange, onChecked }: AuthFormProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(linkError);
  const [notice, setNotice] = useState('');
  const [canResend, setCanResend] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const switchTo = (next: Mode) => {
    setMode(next);
    setError('');
    setNotice('');
    setCanResend(false);
    setSentTo('');
  };

  const run = async (work: () => Promise<void>) => {
    setError('');
    setNotice('');
    setCanResend(false);
    setBusy(true);
    onBusyChange(true);
    try {
      await work();
    } catch (err) {
      setError(friendlyError(err));
      setCanResend((err as { code?: string })?.code === 'email_not_confirmed');
    } finally {
      await onChecked();
      setBusy(false);
      onBusyChange(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (mode === 'login') {
        await signIn(email, password, role);
      } else if (mode === 'signup' && signup) {
        if (password.length < 8) throw { code: 'P0001', message: 'Please use at least 8 characters for your password.' };
        await signup.submit(email, password);
        setPassword('');
        setSentTo(email.trim());
      } else {
        await sendPasswordReset(email);
        setSentTo(email.trim());
      }
    });
  };

  const handleResend = () =>
    run(async () => {
      if (signup) await resendConfirmation(email, signup.confirmPath);
      setNotice('We sent a new link. Please check your inbox.');
    });

  const title = mode === 'login' ? loginTitle : mode === 'signup' ? signup?.title : 'Forgot your password?';
  const subtitle = mode === 'login' ? loginSubtitle : mode === 'signup' ? signup?.subtitle : 'We will email you a link to choose a new one';

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-950 p-4 text-slate-100">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-400 hover:text-slate-100">
          <ArrowLeft size={16} /> Home
        </Link>

        {sentTo ? (
          <div role="status" className="space-y-4 text-center">
            <MailCheck size={44} className="mx-auto text-emerald-400" />
            <h1 className="text-2xl font-bold">Check your email</h1>
            <p className="text-sm leading-relaxed text-slate-300">
              {mode === 'signup' ? (
                <>We sent a link to <strong className="text-white">{sentTo}</strong>. Open it to finish creating your account.</>
              ) : (
                <>If <strong className="text-white">{sentTo}</strong> has an account, we sent it a link to choose a new password.</>
              )}
            </p>
            <p className="text-xs text-slate-400">
              Can&apos;t find it? Look in your spam folder.
              {mode === 'signup' && ' If you already have an account with this email, just log in.'}
            </p>
            <button type="button" onClick={() => switchTo('login')} className={`${linkClass} min-h-11 text-sm`}>
              Back to login
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <Image src="/logo.png" alt="" width={56} height={56} className="rounded-2xl" />
              <div>
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                <p className="text-sm text-slate-400">{subtitle}</p>
              </div>
            </div>

            {error && (
              <Message kind="error">
                {error}
                {canResend && signup && (
                  <button type="button" onClick={handleResend} className={`${linkClass} mt-1 block`}>
                    Send the link again
                  </button>
                )}
              </Message>
            )}
            {notice && <Message kind="success">{notice}</Message>}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && signup?.fields}
              <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              {mode !== 'forgot' && (
                <Field
                  label="Password"
                  hint={mode === 'signup' ? 'At least 8 characters' : undefined}
                  type="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              )}
              {mode === 'login' && (
                <div className="text-right text-sm">
                  <button type="button" onClick={() => switchTo('forgot')} className={linkClass}>
                    Forgot password?
                  </button>
                </div>
              )}
              <button
                type="submit"
                disabled={busy}
                className="min-h-12 w-full cursor-pointer rounded-xl bg-accent-orange px-4 text-base font-bold text-slate-950 transition hover:bg-orange-400 active:scale-[0.98] disabled:opacity-60"
              >
                {busy ? 'Please wait...' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
              </button>
            </form>

            {(signup || mode !== 'login') && (
              <p className="text-center text-sm text-slate-400">
                {mode === 'login' ? (
                  <>New here? <button type="button" onClick={() => switchTo('signup')} className={linkClass}>Create an account</button></>
                ) : (
                  <>Already have an account? <button type="button" onClick={() => switchTo('login')} className={linkClass}>Log in</button></>
                )}
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
