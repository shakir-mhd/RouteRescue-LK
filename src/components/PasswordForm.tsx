'use client';

import React, { useState } from 'react';
import { friendlyError, updatePassword } from '@/utils/secureApi';
import { Field, Message, cardClass, primaryClass } from './ui';

type Result = { kind: 'error' | 'success'; text: string } | null;

export default function PasswordForm() {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setResult({ kind: 'error', text: 'Use at least 8 characters.' });
    if (password !== repeat) return setResult({ kind: 'error', text: 'The two passwords do not match.' });
    setBusy(true);
    try {
      await updatePassword(password);
      setPassword('');
      setRepeat('');
      setResult({ kind: 'success', text: 'Your password was changed.' });
    } catch (err) {
      setResult({ kind: 'error', text: friendlyError(err) });
    }
    setBusy(false);
  };

  return (
    <form onSubmit={handleSubmit} className={`${cardClass} space-y-4 p-5`}>
      <h3 className="text-base font-bold">Change password</h3>
      <Field label="New password" hint="At least 8 characters" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <Field label="Repeat new password" type="password" autoComplete="new-password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
      {result && <Message kind={result.kind}>{result.text}</Message>}
      <button type="submit" disabled={busy} className={primaryClass}>{busy ? 'Saving...' : 'Change password'}</button>
    </form>
  );
}
