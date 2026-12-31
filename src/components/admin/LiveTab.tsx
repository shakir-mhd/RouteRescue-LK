'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { Phone } from 'lucide-react';
import ReasonDialog from '@/components/ReasonDialog';
import { Message, cardClass, dangerClass, secondaryClass } from '@/components/ui';
import type { Mechanic } from '@/utils/store';
import { friendlyError, isClosed, updateRequestStatus, type SecureIncident } from '@/utils/secureApi';

const MapInner = dynamic(() => import('@/components/MapInner'), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-slate-400">Loading the map...</div>,
});

const SRI_LANKA: [number, number] = [7.6, 80.7];
const noop = () => {};

interface LiveTabProps {
  garages: Mechanic[];
  requests: SecureIncident[];
  onChanged: () => Promise<void>;
}

export default function LiveTab({ garages, requests, onChanged }: LiveTabProps) {
  const [cancelling, setCancelling] = useState<SecureIncident | null>(null);
  const [error, setError] = useState('');
  const live = requests.filter((r) => !isClosed(r.status));
  const approved = garages.filter((g) => g.status === 'Approved');

  const handleCancel = async (reason: string) => {
    if (!cancelling) return;
    setError('');
    try {
      await updateRequestStatus(cancelling.id, 'Cancelled', { cancellationReason: reason });
    } catch (err) {
      setError(friendlyError(err));
    }
    await onChanged();
    setCancelling(null);
  };

  return (
    <section className="space-y-5">
      <h2 className="text-lg font-bold">Live rescues {live.length > 0 && `(${live.length})`}</h2>
      {error && <Message kind="error">{error}</Message>}
      {live.length === 0 && <p className={`${cardClass} p-6 text-center text-sm text-slate-400`}>No rescues are happening right now.</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {live.map((r) => {
          const garage = garages.find((g) => g.id === r.mechanicId);
          return (
            <article key={r.id} className={`${cardClass} space-y-3 p-5`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold">{r.category}</h3>
                  <p className="text-sm text-slate-400">{new Date(r.timestamp).toLocaleString('en-LK', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                </div>
                <span className="shrink-0 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200">{r.status}</span>
              </div>
              <dl className="space-y-1 text-sm">
                {[
                  ['Driver', r.driverName],
                  ['Garage', garage?.businessName || 'Garage'],
                  ['Mechanic', r.assignedEmployee?.name || 'Not chosen yet'],
                  ['Total', `LKR ${r.baseTariff.toLocaleString()} (${r.distanceKm} km)`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="text-slate-400">{label}</dt>
                    <dd className="min-w-0 break-words text-right">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-4">
                <a href={`tel:${r.driverPhone}`} className={secondaryClass}><Phone size={16} /> Driver</a>
                {garage && <a href={`tel:${garage.phone}`} className={secondaryClass}><Phone size={16} /> Garage</a>}
                <button type="button" onClick={() => setCancelling(r)} className={dangerClass}>Cancel rescue</button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-bold">Map</h2>
        <div className="isolate h-[55dvh] overflow-hidden rounded-2xl border border-slate-800">
          <MapInner
            userLocation={SRI_LANKA}
            showUserMarker={false}
            incidents={live}
            mechanics={approved}
            reportMode={false}
            reportLocation={SRI_LANKA}
            onReportLocationChange={noop}
            zoom={8}
          />
        </div>
      </div>

      {cancelling && (
        <ReasonDialog
          title="Cancel this rescue?"
          description="The driver and the garage will see your reason."
          reasons={['The driver asked us to cancel', 'The garage did not answer', 'This looks like a false request']}
          confirmLabel="Cancel rescue"
          onConfirm={handleCancel}
          onClose={() => setCancelling(null)}
        />
      )}
    </section>
  );
}
