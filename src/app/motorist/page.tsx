'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import DriverAuth from '@/components/driver/DriverAuth';
import DriverDashboard from '@/components/driver/DriverDashboard';
import MechanicRobotChat from '@/components/MechanicRobotChat';
import { signOut, useAccount } from '@/utils/secureApi';

export default function MotoristPage() {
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

  if (!account || signingIn) return <DriverAuth onBusyChange={setSigningIn} onChecked={refresh} />;

  if (account.role !== 'driver') {
    const home = account.role === 'garage' ? '/mechanic' : account.role === 'admin' ? '/admin' : null;
    return (
      <main className="grid min-h-dvh place-items-center bg-slate-950 p-4 text-slate-100">
        <div className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
          <h1 className="text-lg font-bold">This page is for drivers</h1>
          <p className="text-sm text-slate-400">You are logged in as {account.email}.</p>
          {home && (
            <Link href={home} className="flex min-h-12 items-center justify-center rounded-xl bg-accent-orange text-sm font-bold text-slate-950">
              Go to my {account.role} page
            </Link>
          )}
          <button type="button" onClick={signOut} className="min-h-11 w-full cursor-pointer text-sm font-semibold text-amber-400 hover:underline">
            Log out
          </button>
        </div>
      </main>
    );
  }

  return (
    <>
      <DriverDashboard key={account.id} />
      <MechanicRobotChat userRole="driver" />
    </>
  );
}
