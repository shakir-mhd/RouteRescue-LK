'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence } from 'framer-motion';
import { Activity, ArrowLeft, History, LogOut, Map as MapIcon, MapPin, Navigation } from 'lucide-react';
import MapDashboard from '@/components/MapDashboard';
import TriageDrawer from '@/components/TriageDrawer';
import LiveTracker from '@/components/LiveTracker';
import InvoiceModal from '@/components/InvoiceModal';
import FeedbackModal from '@/components/FeedbackModal';
import ReasonDialog from '@/components/ReasonDialog';
import DriverHistory from './DriverHistory';
import { SRI_LANKA_REGIONS, calculateDistanceKm, type Incident } from '@/utils/store';
import {
  createRequest,
  fetchApprovedGarages,
  fetchMyDriverProfile,
  fetchRequests,
  fetchReviews,
  fetchRoadHazards,
  fetchSettings,
  friendlyError,
  isClosed,
  signOut,
  updateRequestStatus,
  useLiveData,
  type PriceSettings,
  type SecureIncident,
} from '@/utils/secureApi';

type Coords = [number, number];
const DISMISSED_KEY = 'routerescue_seen_requests';
const DAY_MS = 24 * 60 * 60 * 1000;

const inSriLanka = ([lat, lng]: Coords) => lat >= 5.5 && lat <= 10.2 && lng >= 79.3 && lng <= 82.2;

const nearestRegion = (at: Coords) =>
  SRI_LANKA_REGIONS.reduce((best, r) =>
    calculateDistanceKm(at[0], at[1], ...r.coords) < calculateDistanceKm(at[0], at[1], ...best.coords) ? r : best
  );

function readDismissed(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(DISMISSED_KEY) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export default function DriverDashboard() {
  const requests = useLiveData<SecureIncident[]>(fetchRequests, []);
  const garages = useLiveData(fetchApprovedGarages, []);
  const hazards = useLiveData(fetchRoadHazards, [], true, 15000);
  const reviews = useLiveData(fetchReviews, [], true, 60000);
  const prices = useLiveData<PriceSettings | null>(fetchSettings, null, true, 30000);
  const profile = useLiveData(fetchMyDriverProfile, null, true, 300000);

  const [view, setView] = useState<'map' | 'tracker'>('map');
  const [reportStep, setReportStep] = useState<'off' | 'pin' | 'form'>('off');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [invoiceFor, setInvoiceFor] = useState<SecureIncident | null>(null);
  const [reviewFor, setReviewFor] = useState<SecureIncident | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [dismissed, setDismissed] = useState(readDismissed);

  // ---------- Location ----------
  const [gps, setGps] = useState<Coords | null>(null);
  const [region, setRegion] = useState(SRI_LANKA_REGIONS[0]);
  const [center, setCenter] = useState<Coords>(SRI_LANKA_REGIONS[0].coords);
  const [zoom, setZoom] = useState(13);
  const [pin, setPin] = useState<Coords>(SRI_LANKA_REGIONS[0].coords);
  // The map follows the first GPS result only, so it never jumps while the driver is looking around
  const centredOnGps = useRef(false);
  const lastFix = useRef<Coords | null>(null);

  const goTo = (at: Coords, nextZoom: number) => {
    centredOnGps.current = true;
    setCenter(at);
    setZoom(nextZoom);
  };

  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const at: Coords = [coords.latitude, coords.longitude];
        lastFix.current = at;
        if (!inSriLanka(at)) return;
        setGps(at);
        if (!centredOnGps.current) {
          centredOnGps.current = true;
          setCenter(at);
          setZoom(15);
          setRegion(nearestRegion(at));
        }
      },
      () => {}, // without GPS the driver can still choose a region and place the pin
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, []);

  const showLocation = (at: Coords) => {
    if (!inSriLanka(at)) return setNotice('You seem to be outside Sri Lanka. Choose a region at the top to look around.');
    setNotice('');
    setGps(at);
    setRegion(nearestRegion(at));
    goTo(at, 16);
    if (reportStep === 'pin') setPin(at);
  };

  const handleLocateMe = () => {
    if (lastFix.current) return showLocation(lastFix.current);
    if (!('geolocation' in navigator)) return setNotice('This device cannot share its location. Choose your region at the top.');
    setNotice('Finding your location...');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => showLocation([coords.latitude, coords.longitude]),
      () => setNotice('We could not get your location. Allow location in your browser, or choose your region at the top.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleRegion = (name: string) => {
    const next = SRI_LANKA_REGIONS.find((r) => r.name === name);
    if (!next) return;
    setRegion(next);
    goTo(next.coords, 13);
    if (reportStep === 'pin') setPin(next.coords);
  };

  // ---------- The request on the tracker ----------
  const active = requests.data.find((r) => !isClosed(r.status)) || null;
  const latest = requests.data[0];
  // If the garage or admin closed the last request, keep showing the result until the driver has seen it
  const justClosed =
    latest &&
    isClosed(latest.status) &&
    latest.cancelledBy !== 'driver' &&
    !dismissed.includes(latest.id) &&
    new Date().getTime() - new Date(latest.timestamp).getTime() < DAY_MS
      ? latest
      : null;
  const tracked = active || justClosed;

  const garageById = (id: string | number) => garages.data.find((g) => g.id === id);
  const garageName = (id: string | number) => garageById(id)?.businessName || 'Garage';
  const reviewedIds = new Set(reviews.data.map((r) => r.incidentId));

  const totals = new Map<string, { sum: number; count: number }>();
  for (const r of reviews.data) {
    const t = totals.get(String(r.mechanicId)) || { sum: 0, count: 0 };
    totals.set(String(r.mechanicId), { sum: t.sum + r.rating, count: t.count + 1 });
  }
  const ratings = new Map([...totals].map(([id, t]) => [id, { average: t.sum / t.count, count: t.count }]));

  const dismiss = (id: string) => {
    const next = [id, ...dismissed].slice(0, 20);
    setDismissed(next);
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    } catch {
      // Private browsing can block storage; the message will simply show again next time
    }
  };

  const startReport = () => {
    if (active) return setView('tracker');
    setNotice('');
    // Start from the real location, unless the driver is looking at another region
    const lookingElsewhere = gps && nearestRegion(gps).name !== region.name;
    const start = gps && !lookingElsewhere ? gps : center;
    setPin(start);
    goTo(start, 16);
    setView('map');
    setReportStep('pin');
  };

  const sendRequest = async (category: string, garageId: string): Promise<string | null> => {
    try {
      await createRequest({ garageId, category, lat: pin[0], lng: pin[1] });
      await requests.reload();
      setReportStep('off');
      setView('tracker');
      return null;
    } catch (err) {
      garages.reload();
      return friendlyError(err);
    }
  };

  const changeStatus = async (status: Incident['status'], cancellationReason?: string) => {
    if (!active) return;
    setBusy(true);
    setNotice('');
    try {
      const updated = await updateRequestStatus(active.id, status, { cancellationReason });
      if (status === 'Resolved') setInvoiceFor(updated);
      if (status === 'Cancelled') setView('map');
    } catch (err) {
      setNotice(friendlyError(err));
    }
    await requests.reload();
    setCancelOpen(false);
    setBusy(false);
  };

  const problem = notice || requests.error || garages.error;
  const tabClass = (on: boolean) =>
    `relative flex min-h-12 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-semibold transition ${
      on ? 'bg-accent-orange/15 text-accent-orange' : 'text-slate-300 hover:bg-slate-800'
    }`;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-slate-950 text-slate-100">
      <header className="fixed inset-x-0 top-0 z-50 flex h-14 items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/90 px-3 backdrop-blur-xl sm:px-4">
        <Link href="/" aria-label="Home" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-300 hover:bg-slate-800">
          <ArrowLeft size={20} />
        </Link>

        {view === 'map' ? (
          <label className="flex h-11 min-w-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3">
            <MapPin size={16} className="shrink-0 text-accent-orange" />
            <span className="sr-only">Region</span>
            <select
              value={region.name}
              onChange={(e) => handleRegion(e.target.value)}
              className="min-w-0 cursor-pointer bg-transparent text-sm font-semibold text-slate-100 focus:outline-none"
            >
              {SRI_LANKA_REGIONS.map((r) => (
                <option key={r.name} value={r.name} className="bg-slate-950">{r.name}</option>
              ))}
            </select>
          </label>
        ) : (
          <h1 className="text-base font-bold">Live tracker</h1>
        )}

        <div className="flex shrink-0 items-center gap-1">
          <span className="hidden max-w-40 truncate text-sm text-slate-300 sm:block">{profile.data?.name}</span>
          <button
            type="button"
            onClick={signOut}
            aria-label="Log out"
            title="Log out"
            className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-slate-300 hover:bg-slate-800"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {problem && (
        <div role="alert" className="fixed inset-x-4 top-32 z-[60] mx-auto flex max-w-md items-start justify-between gap-3 rounded-xl border border-amber-500/50 bg-slate-900 p-3 text-sm text-amber-100 shadow-xl sm:top-18">
          <span>{problem}</span>
          {notice && (
            <button type="button" onClick={() => setNotice('')} className="cursor-pointer font-semibold text-amber-400">OK</button>
          )}
        </div>
      )}

      <main className="h-full">
        <div className={view === 'map' ? 'h-full' : 'hidden'}>
          <MapDashboard
            gpsLocation={gps}
            mapCenter={center}
            myRequest={active}
            hazards={hazards.data}
            mechanics={garages.data}
            reportMode={reportStep !== 'off'}
            reportLocation={pin}
            onReportLocationChange={(lat, lng) => setPin([lat, lng])}
            onLocateMe={handleLocateMe}
            zoom={zoom}
          />
        </div>
        {view === 'tracker' && (
          <div className="h-full overflow-y-auto">
            <LiveTracker
              request={tracked}
              loaded={requests.loaded}
              garage={tracked ? garageById(tracked.mechanicId) : undefined}
              busy={busy}
              canRate={!!tracked && reviews.loaded && !reviewedIds.has(tracked.id)}
              onReport={startReport}
              onCancel={() => setCancelOpen(true)}
              onConfirmArrival={() => changeStatus('On-Site Repair')}
              onResolve={() => changeStatus('Resolved')}
              onDismiss={() => {
                if (!tracked) return;
                dismiss(tracked.id);
                if (tracked.status === 'Cancelled') startReport();
                else setView('map');
              }}
              onInvoice={() => setInvoiceFor(tracked)}
              onRate={() => setReviewFor(tracked)}
            />
          </div>
        )}
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[1000] bg-gradient-to-t from-slate-950 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
        <div className="pointer-events-auto mx-auto max-w-md space-y-3">
          {reportStep === 'pin' ? (
            <section className="space-y-3 rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl">
              <div>
                <h2 className="text-base font-bold">Where is your vehicle?</h2>
                <p className="text-sm text-slate-400">Tap the map or drag the pin to the right place.</p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setReportStep('off')}
                  className="min-h-12 flex-1 cursor-pointer rounded-xl border border-slate-700 text-sm font-semibold hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (inSriLanka(pin)) setReportStep('form');
                    else setNotice('Please place the pin inside Sri Lanka.');
                  }}
                  className="min-h-12 flex-[2] cursor-pointer rounded-xl bg-accent-orange text-sm font-bold text-slate-950 hover:bg-orange-400"
                >
                  This is the place
                </button>
              </div>
            </section>
          ) : (
            <>
              {view === 'map' && requests.loaded && (
                <button
                  type="button"
                  onClick={active ? () => setView('tracker') : startReport}
                  className="flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent-orange text-base font-bold text-slate-950 shadow-lg shadow-orange-950/50 transition hover:bg-orange-400 active:scale-[0.98]"
                >
                  <Navigation size={20} />
                  {active ? 'Follow my request' : 'Report a breakdown'}
                </button>
              )}
              <nav aria-label="Driver" className="flex gap-1 rounded-2xl border border-slate-800 bg-slate-900 p-1.5 shadow-2xl">
                <button type="button" aria-current={view === 'map' ? 'page' : undefined} onClick={() => setView('map')} className={tabClass(view === 'map')}>
                  <MapIcon size={18} /> Map
                </button>
                <button type="button" aria-current={view === 'tracker' ? 'page' : undefined} onClick={() => setView('tracker')} className={tabClass(view === 'tracker')}>
                  <Activity size={18} /> Tracker
                  {tracked && <span className="absolute right-1/3 top-1.5 h-2 w-2 rounded-full bg-accent-orange" />}
                </button>
                <button type="button" onClick={() => setHistoryOpen(true)} className={tabClass(false)}>
                  <History size={18} /> History
                </button>
              </nav>
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {reportStep === 'form' && (
          <TriageDrawer
            key="triage"
            location={pin}
            garages={garages.data}
            prices={prices.data}
            ratings={ratings}
            onBack={() => setReportStep('pin')}
            onSubmit={sendRequest}
          />
        )}
        {historyOpen && (
          <DriverHistory
            key="history"
            requests={requests.data}
            reviewedIds={reviewedIds}
            garageName={garageName}
            onClose={() => setHistoryOpen(false)}
            onRate={setReviewFor}
            onInvoice={setInvoiceFor}
          />
        )}
      </AnimatePresence>

      {cancelOpen && active && (
        <ReasonDialog
          title="Cancel this request?"
          description="The garage will be told right away."
          reasons={['I fixed the problem', 'I found other help', 'It is taking too long']}
          confirmLabel="Cancel request"
          onConfirm={(reason) => changeStatus('Cancelled', reason)}
          onClose={() => setCancelOpen(false)}
        />
      )}

      <InvoiceModal
        isOpen={!!invoiceFor}
        onClose={() => setInvoiceFor(null)}
        incident={invoiceFor}
        mechanic={invoiceFor ? garageById(invoiceFor.mechanicId) : undefined}
        onOpenFeedback={invoiceFor && !reviewedIds.has(invoiceFor.id) ? () => setReviewFor(invoiceFor) : undefined}
      />
      {reviewFor && (
        <FeedbackModal
          key={reviewFor.id}
          request={reviewFor}
          garageName={garageName(reviewFor.mechanicId)}
          onClose={() => setReviewFor(null)}
          onSaved={reviews.reload}
        />
      )}
    </div>
  );
}
