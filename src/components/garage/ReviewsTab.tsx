'use client';

import React from 'react';
import { Star } from 'lucide-react';
import { MonthlyIncidentTrendChart } from '@/components/AnalyticsCharts';
import { cardClass } from '@/components/ui';
import type { FeedbackItem } from '@/utils/store';
import type { SecureIncident } from '@/utils/secureApi';

const Stars = ({ rating }: { rating: number }) => (
  <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex">
    {[1, 2, 3, 4, 5].map((n) => (
      <Star key={n} size={16} className={n <= Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-600'} />
    ))}
  </span>
);

export default function ReviewsTab({ reviews, jobs }: { reviews: FeedbackItem[]; jobs: SecureIncident[] }) {
  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

  return (
    <section className="space-y-5">
      <h2 className="text-lg font-bold">Reviews</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className={`${cardClass} flex flex-col items-center justify-center gap-2 p-6 text-center`}>
          {reviews.length ? (
            <>
              <strong className="text-5xl font-bold tabular-nums">{average.toFixed(1)}</strong>
              <Stars rating={average} />
              <p className="text-sm text-slate-400">from {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</p>
            </>
          ) : (
            <p className="text-sm text-slate-400">No reviews yet. Drivers can review you after a finished job.</p>
          )}
        </div>
        <MonthlyIncidentTrendChart incidents={jobs} />
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {reviews.map((r) => (
          <li key={r.id} className={`${cardClass} space-y-2 p-4`}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold">{r.driverName}</h3>
              <Stars rating={r.rating} />
            </div>
            {r.comment && <p className="break-words text-sm text-slate-200">{r.comment}</p>}
            {!!r.tags?.length && <p className="text-sm text-slate-400">{r.tags.join(', ')}</p>}
            <p className="text-xs text-slate-400">{new Date(r.createdAt).toLocaleDateString('en-LK', { dateStyle: 'medium' })}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
