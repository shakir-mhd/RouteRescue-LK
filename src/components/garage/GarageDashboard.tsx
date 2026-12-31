'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, History, Hourglass, LogOut, Power, Settings, ShieldX, Star, Users, Wrench } from 'lucide-react';
import { Message, cardClass, primaryClass, secondaryClass } from '@/components/ui';
import type { Mechanic } from '@/utils/store';
import {
  fetchMyGarage,
  fetchRequests,
  fetchReviews,
  friendlyError,
  isClosed,
  setMyGarageOpen,
  signOut,
  useLiveData,
  type SecureIncident,
} from '@/utils/secureApi';
import { playBeep, unlockSound } from '@/utils/sound';
import HistoryTab from './HistoryTab';
import JobsTab from './JobsTab';
import ReviewsTab from './ReviewsTab';
import SettingsTab from './SettingsTab';
import StaffTab from './StaffTab';

const TABS = [
  { id: 'jobs', label: 'Jobs', icon: Wrench },
  { id: 'staff', label: 'Staff', icon: Users },
  { id: 'history', label: 'History', icon: History },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;
type TabId = (typeof TABS)[number]['id'];

function StatusScreen({ garage, onCheck }: { garage: Mechanic; onCheck: () => Promise<void> }) {
  const [checking, setChecking] = useState(false);
  const pending = garage.status === 'Pending';
  const [title, text] = pending
    ? ['We are checking your garage', 'An admin will check your details. This page opens by itself when you are approved.']
    : garage.status === 'Rejected'
      ? ['Your garage was not approved', 'An admin checked your details and could not approve them.']
      : ['Your garage is paused', 'An admin paused your account, so drivers cannot see your garage right now.'];
  const Icon = pending ? Hourglass : ShieldX;

  return (
    <main className="grid min-h-dvh place-items-center bg-slate-950 p-4 text-slate-100">
      <div className={`${cardClass} w-full max-w-md space-y-4 p-6 text-center`}>
        <Icon size={44} className={`mx-auto ${pending ? 'text-amber-300' : 'text-red-300'}`} />
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="text-sm font-semibold text-slate-200">{garage.businessName}</p>
        <p className="text-sm leading-relaxed text-slate-300">{text}</p>
        {!pending && (
          <p className="text-sm text-slate-300">
            Questions? Email <a href="mailto:routerescuelk@gmail.com" className="font-semibold text-amber-400 hover:underline">routerescuelk@gmail.com</a>
          </p>
        )}
        <div className="flex gap-3">
          <button type="button" onClick={signOut} className={`${secondaryClass} flex-1`}>Log out</button>
          <button
            type="button"
            disabled={checking}
            onClick={async () => {
              setChecking(true);
              await onCheck();
              setChecking(false);
            }}
            className={`${primaryClass} flex-1`}
          >
            {checking ? 'Checking...' : 'Check again'}
          </button>
        </div>
      </div>
    </main>
  );
}

export default function GarageDashboard() {
  const mine = useLiveData<Mechanic | null>(fetchMyGarage, null, true, 10000);
  const requests = useLiveData<SecureIncident[]>(fetchRequests, [], true, 5000, true);
  const reviews = useLiveData(fetchReviews, [], true, 60000);
  const [tab, setTab] = useState<TabId>('jobs');
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState('');
  const garage = mine.data;
  const waiting = requests.data.filter((r) => r.status === 'Request Sent').length;

  // Sound needs one tap or key press first, so it is prepared on the first one
  useEffect(() => {
    window.addEventListener('pointerdown', unlockSound, { once: true });
    window.addEventListener('keydown', unlockSound, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockSound);
      window.removeEventListener('keydown', unlockSound);
    };
  }, []);

  // Beep every 10 seconds until every new request is answered, and show the number on the browser tab
  const normalTitle = useRef('');
  useEffect(() => {
    normalTitle.current ||= document.title;
    if (waiting === 0) return;
    document.title = `(${waiting}) New request - RouteRescue LK`;
    playBeep(3);
    const timer = setInterval(() => playBeep(3), 10000);
    return () => {
      clearInterval(timer);
      document.title = normalTitle.current;
    };
  }, [waiting]);

  if (!garage) {
    return (
      <main className="grid min-h-dvh place-items-center bg-slate-950 p-4">
        {mine.error ? <Message kind="error">{mine.error}</Message> : <p role="status" className="text-sm text-slate-400">Loading...</p>}
      </main>
    );
  }
  if (garage.status !== 'Approved') return <StatusScreen garage={garage} onCheck={mine.reload} />;

  const activeCount = requests.data.filter((r) => !isClosed(r.status)).length;
  const refresh = async () => {
    await Promise.all([requests.reload(), mine.reload()]);
  };

  const toggleOpen = async () => {
    setSwitching(true);
    setError('');
    try {
      await setMyGarageOpen(!garage.isOpen);
      await mine.reload();
    } catch (err) {
      setError(friendlyError(err));
    }
    setSwitching(false);
  };

  const problem = error || mine.error || requests.error;

  return (
    <div className="min-h-dvh bg-slate-950 pb-44 text-slate-100 sm:pb-24">
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-2 sm:px-6">
          <Link href="/" aria-label="Home" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-300 hover:bg-slate-800"><ArrowLeft size={20} /></Link>
          <div className="min-w-0 flex-grow">
            <h1 className="truncate text-base font-bold sm:text-lg">{garage.businessName}</h1>
            <p className="truncate text-xs text-slate-400">
              {garage.tier} plan · {activeCount} of {garage.maxCapacity} jobs
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={garage.isOpen}
            aria-label="Open for requests"
            disabled={switching}
            onClick={toggleOpen}
            className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-bold transition disabled:opacity-60 ${
              garage.isOpen ? 'border-emerald-400 bg-emerald-500 text-slate-950 hover:bg-emerald-400' : 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Power size={16} /> {garage.isOpen ? 'Open' : 'Closed'}
          </button>
          <button type="button" onClick={signOut} aria-label="Log out" title="Log out" className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl text-slate-300 hover:bg-slate-800"><LogOut size={18} /></button>
        </div>
      </header>

      <nav
        aria-label="Garage"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-800 bg-slate-950 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 sm:static sm:mx-auto sm:max-w-6xl sm:border-0 sm:px-6 sm:pt-5"
      >
        <div className="flex gap-1 sm:gap-2">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
              className={`relative flex min-h-12 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-semibold transition sm:flex-none sm:flex-row sm:gap-2 sm:px-4 sm:text-sm ${
                tab === id ? 'bg-accent-orange/15 text-accent-orange' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon size={18} /> {label}
              {id === 'jobs' && waiting > 0 && (
                <span className="absolute right-1/4 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent-orange px-1 text-xs font-bold text-slate-950 sm:static">{waiting}</span>
              )}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 sm:px-6">
        {problem && <Message kind="error">{problem}</Message>}
        {tab === 'jobs' && <JobsTab garage={garage} jobs={requests.data} loaded={requests.loaded} onChanged={refresh} />}
        {tab === 'staff' && <StaffTab staff={garage.employees} onChanged={mine.reload} />}
        {tab === 'history' && <HistoryTab garage={garage} jobs={requests.data} />}
        {tab === 'reviews' && <ReviewsTab reviews={reviews.data.filter((r) => r.mechanicId === garage.id)} jobs={requests.data} />}
        {tab === 'settings' && <SettingsTab garage={garage} onChanged={mine.reload} />}
      </main>
    </div>
  );
}
