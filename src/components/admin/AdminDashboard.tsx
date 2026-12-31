'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowLeft, Building2, History, LayoutDashboard, LogOut, Settings } from 'lucide-react';
import RequestHistory from '@/components/RequestHistory';
import TabNav from '@/components/TabNav';
import { Message } from '@/components/ui';
import type { Mechanic, SubscriptionPlan } from '@/utils/store';
import {
  fetchAllGarages,
  fetchPlans,
  fetchRequests,
  fetchReviews,
  fetchSettings,
  isClosed,
  signOut,
  useLiveData,
  type PriceSettings,
  type SecureIncident,
} from '@/utils/secureApi';
import { generateAdminReportPDF } from '@/utils/pdfGenerator';
import GaragesTab from './GaragesTab';
import LiveTab from './LiveTab';
import OverviewTab from './OverviewTab';
import SettingsTab from './SettingsTab';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'live', label: 'Live', icon: Activity },
  { id: 'garages', label: 'Garages', icon: Building2 },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;
export type AdminTab = (typeof TABS)[number]['id'];
export type GarageFilter = 'All' | 'Pending' | 'Moving' | 'Approved' | 'Paused' | 'Rejected';

export default function AdminDashboard({ email }: { email: string }) {
  const garages = useLiveData<Mechanic[]>(fetchAllGarages, [], true, 10000);
  const requests = useLiveData<SecureIncident[]>(fetchRequests, []);
  const plans = useLiveData<SubscriptionPlan[]>(fetchPlans, [], true, 60000);
  const prices = useLiveData<PriceSettings | null>(fetchSettings, null, true, 60000);
  const reviews = useLiveData(fetchReviews, [], true, 60000);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [filter, setFilter] = useState<GarageFilter>('All');

  const live = requests.data.filter((r) => !isClosed(r.status)).length;
  const toDecide = garages.data.filter((g) => g.status === 'Pending' || g.pendingLocation).length;
  const garageOf = (r: SecureIncident) => garages.data.find((g) => g.id === r.mechanicId);
  const problem = garages.error || requests.error || plans.error || prices.error;
  const ready = garages.loaded && requests.loaded && plans.loaded;

  return (
    <div className="min-h-dvh bg-slate-950 pb-28 text-slate-100 sm:pb-16">
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-2 sm:px-6">
          <Link href="/" aria-label="Home" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-300 hover:bg-slate-800"><ArrowLeft size={20} /></Link>
          <div className="min-w-0 flex-grow">
            <h1 className="text-base font-bold sm:text-lg">RouteRescue admin</h1>
            <p className="truncate text-xs text-slate-400">{email}</p>
          </div>
          <button type="button" onClick={signOut} aria-label="Log out" title="Log out" className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl text-slate-300 hover:bg-slate-800"><LogOut size={18} /></button>
        </div>
      </header>

      <TabNav
        label="Admin"
        tabs={TABS}
        current={tab}
        onSelect={(next) => {
          setTab(next);
          setFilter('All');
        }}
        badges={{ live, garages: toDecide }}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 sm:px-6">
        {problem && <Message kind="error">{problem}</Message>}
        {!ready && !problem && <p role="status" className="py-16 text-center text-sm text-slate-400">Loading...</p>}
        {ready && tab === 'overview' && (
          <OverviewTab
            garages={garages.data}
            requests={requests.data}
            plans={plans.data}
            reviews={reviews.data}
            onOpen={(next, nextFilter) => {
              setTab(next);
              setFilter(nextFilter || 'All');
            }}
          />
        )}
        {ready && tab === 'live' && <LiveTab garages={garages.data} requests={requests.data} onChanged={requests.reload} />}
        {ready && tab === 'garages' && (
          <GaragesTab
            garages={garages.data}
            loaded={garages.loaded}
            plans={plans.data}
            requests={requests.data}
            reviews={reviews.data}
            filter={filter}
            onFilter={setFilter}
            onChanged={garages.reload}
          />
        )}
        {ready && tab === 'history' && (
          <RequestHistory
            requests={requests.data}
            amountLabel="Paid by drivers"
            amount={(r) => r.baseTariff}
            people={(r) => `${r.driverName} with ${garageOf(r)?.businessName || 'a garage'}`}
            cancelledBy={{ driver: 'the driver', mechanic: 'the garage', admin: 'an admin' }}
            garageOf={garageOf}
            onReport={(list, period) => generateAdminReportPDF(list, garages.data, period)}
          />
        )}
        {ready && tab === 'settings' && (
          <SettingsTab
            prices={prices.data}
            plans={plans.data}
            garages={garages.data}
            onPricesChanged={prices.reload}
            onPlansChanged={async () => {
              await Promise.all([plans.reload(), garages.reload()]);
            }}
          />
        )}
      </main>
    </div>
  );
}
