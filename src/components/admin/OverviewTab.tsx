'use client';

import React from 'react';
import { ChevronRight, CircleCheck } from 'lucide-react';
import { CategoryDistributionChart, MonthlyIncidentTrendChart } from '@/components/AnalyticsCharts';
import { cardClass } from '@/components/ui';
import type { FeedbackItem, Mechanic, SubscriptionPlan } from '@/utils/store';
import { isClosed, type SecureIncident } from '@/utils/secureApi';
import type { AdminTab, GarageFilter } from './AdminDashboard';

interface OverviewTabProps {
  garages: Mechanic[];
  requests: SecureIncident[];
  plans: SubscriptionPlan[];
  reviews: FeedbackItem[];
  onOpen: (tab: AdminTab, filter?: GarageFilter) => void;
}

export default function OverviewTab({ garages, requests, plans, reviews, onOpen }: OverviewTabProps) {
  const approved = garages.filter((g) => g.status === 'Approved');
  const finished = requests.filter((r) => r.status === 'Resolved');
  const live = requests.filter((r) => !isClosed(r.status)).length;
  const waiting = garages.filter((g) => g.status === 'Pending').length;
  const moving = garages.filter((g) => g.pendingLocation).length;
  const priceOf = (tier: string) => plans.find((p) => p.name.toLowerCase() === tier.toLowerCase())?.price || 0;
  const average = reviews.length ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : '-';

  const todo = [
    waiting > 0 && { text: `${waiting} ${waiting === 1 ? 'garage is' : 'garages are'} waiting for approval`, open: () => onOpen('garages', 'Pending') },
    moving > 0 && { text: `${moving} ${moving === 1 ? 'garage wants' : 'garages want'} to change location`, open: () => onOpen('garages', 'Moving') },
    live > 0 && { text: `${live} ${live === 1 ? 'rescue is' : 'rescues are'} happening now`, open: () => onOpen('live') },
  ].filter((t) => t !== false);

  const stats = [
    ['Active garages', approved.length.toLocaleString()],
    ['Finished jobs', finished.length.toLocaleString()],
    ['Average rating', average],
    ['Paid by drivers', `LKR ${finished.reduce((sum, r) => sum + r.baseTariff, 0).toLocaleString()}`],
    ['Platform fees', `LKR ${finished.reduce((sum, r) => sum + r.platformFee, 0).toLocaleString()}`],
    ['Garage plans per month', `LKR ${approved.reduce((sum, g) => sum + priceOf(g.tier), 0).toLocaleString()}`],
  ];

  return (
    <section className="space-y-6">
      <h2 className="text-lg font-bold">Overview</h2>
      {todo.length === 0 ? (
        <p className={`${cardClass} flex items-center gap-2 p-4 text-sm text-slate-300`}><CircleCheck size={18} className="text-emerald-400" /> Nothing needs your attention.</p>
      ) : (
        <ul className="space-y-2">
          {todo.map((t) => (
            <li key={t.text}>
              <button
                type="button"
                onClick={t.open}
                className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-accent-orange/50 bg-accent-orange/10 px-4 py-3 text-left text-sm font-semibold hover:bg-accent-orange/15"
              >
                {t.text} <ChevronRight size={18} className="shrink-0 text-accent-orange" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className={`${cardClass} p-4`}>
            <dt className="text-sm text-slate-400">{label}</dt>
            <dd className="mt-1 break-words text-xl font-bold tabular-nums sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 lg:grid-cols-2">
        <MonthlyIncidentTrendChart incidents={requests} />
        <CategoryDistributionChart incidents={requests} />
      </div>
    </section>
  );
}
