'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { signOut, useAccount, type Account, type AccountRole } from '@/utils/secureApi';
import { linkClass, primaryClass } from './ui';

const HOMES: Record<AccountRole, string> = { driver: '/motorist', garage: '/mechanic', admin: '/admin' };

export interface LoginProps {
  onBusyChange: (busy: boolean) => void;
  onChecked: () => Promise<void>;
}

// Shows the login form, or a clear message for the wrong kind of account, before the real page
export default function RoleGate({
  role,
  login: Login,
  children,
}: {
  role: AccountRole;
  login: React.ComponentType<LoginProps>;
  children: (account: Account) => React.ReactNode;
}) {
  const { account, loading, refresh } = useAccount();
  // While a login is being checked, the login form stays on screen so it can show any error
  const [signingIn, setSigningIn] = useState(false);

  if (loading) {
    return (
      <main className="grid min-h-dvh place-items-center bg-slate-950">
        <p role="status" className="text-sm text-slate-400">Loading...</p>
      </main>
    );
  }

  if (!account || signingIn) return <Login onBusyChange={setSigningIn} onChecked={refresh} />;

  if (account.role !== role) {
    return (
      <main className="grid min-h-dvh place-items-center bg-slate-950 p-4 text-slate-100">
        <div className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
          <h1 className="text-lg font-bold">This page is for {role === 'admin' ? 'admins' : `${role}s`}</h1>
          <p className="break-words text-sm text-slate-400">You are logged in as {account.email}.</p>
          {account.role && (
            <Link href={HOMES[account.role]} className={`${primaryClass} w-full`}>
              Go to my {account.role} page
            </Link>
          )}
          <button type="button" onClick={signOut} className={`${linkClass} min-h-11 w-full text-sm`}>Log out</button>
        </div>
      </main>
    );
  }

  return children(account);
}
