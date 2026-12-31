'use client';

// All logins and database calls for RouteRescue LK go through this file.
// The database (RLS rules and triggers) decides what each person may read or change.

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import type {
  Driver,
  Employee,
  FeedbackItem,
  Incident,
  Mechanic,
  PendingLocationRequest,
  SubscriptionPlan,
} from './store';

type Row = Record<string, any>;
export type AccountRole = 'driver' | 'garage' | 'admin';
export interface Account {
  id: string;
  email: string;
  role: AccountRole | null;
}

// Prices are saved with each request, so an invoice never changes later.
// baseTariff is the FULL total: flatFee + distanceFee + platformFee. Never add fees to it again.
export type SecureIncident = Incident & {
  flatFee: number;
  perKmRate: number;
  distanceFee: number;
  platformFee: number;
};
export interface PriceSettings {
  flatRate: number;
  perKmRate: number;
  platformFee: number;
}

// The price to show a driver before booking. The database uses the same formula.
export function quotePrice(distanceKm: number, prices: PriceSettings) {
  const distanceFee = Math.ceil(Number((distanceKm * prices.perKmRate).toFixed(6)));
  return { flatFee: prices.flatRate, distanceFee, platformFee: prices.platformFee, total: prices.flatRate + distanceFee + prices.platformFee };
}

// The price lines of a saved request, for the tracker, history and invoices
export function priceLines(request: Incident & Partial<SecureIncident>) {
  return {
    flatFee: request.flatFee ?? request.baseTariff,
    perKmRate: request.perKmRate ?? 0,
    distanceFee: request.distanceFee ?? 0,
    platformFee: request.platformFee ?? 0,
    total: request.baseTariff,
  };
}

// What the garage earns: the total without the platform fee
export const garageShare = (r: Incident & Partial<SecureIncident>) => r.baseTariff - (r.platformFee ?? 0);

export const isValidNic = (nic: string) => /^([0-9]{9}[vVxX]|[0-9]{12})$/.test(nic.trim());

export const inSriLanka = (lat: number, lng: number) => lat >= 5.5 && lat <= 10.2 && lng >= 79.3 && lng <= 82.2;

export const isClosed = (status: Incident['status']) => status === 'Resolved' || status === 'Cancelled';

// Saves every Sri Lankan number the same way: 077 123 4567, 771234567 and +94771234567 become +94771234567
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '').replace(/^(?:0094|94(?=\d{9}$)|0)/, '');
  if (!/^[1-9]\d{8}$/.test(digits)) throw { code: 'P0001', message: 'Please enter a valid Sri Lankan phone number.' };
  return `+94${digits}`;
}

// ---------- Errors ----------
export function friendlyError(err: unknown): string {
  const message = String((err as any)?.message || err || '');
  const code = String((err as any)?.code || '');
  if (code === 'invalid_credentials') return 'Wrong email or password.';
  if (code === 'email_not_confirmed') return 'Please confirm your email first. Check your inbox.';
  if (code === 'weak_password') return 'Please choose a stronger password.';
  if (code === 'user_already_exists') return 'An account with this email already exists.';
  if (code === 'same_password') return 'Please choose a password you have not used here before.';
  if (code === 'email_address_invalid' || code === 'validation_failed') return 'Please enter a valid email address.';
  if (code === 'email_address_not_authorized') return 'Email sending is not set up yet. Please try again later.';
  if (code.startsWith('over_')) return 'Too many tries. Please wait a few minutes.';
  if (code === '23505' && message.includes('one_active_request')) return 'You already have an active request.';
  if (code === '23505') return 'This has already been saved.';
  if (code === 'P0001') return message; // clear messages written in our own database rules
  if (message === 'Failed to fetch') return 'No internet connection. Please try again.';
  console.error('RouteRescue error:', code, message);
  return 'Something went wrong. Please check your details and try again.';
}

function must<T>(result: { data: T; error: any }): NonNullable<T> {
  if (result.error) throw result.error;
  return result.data as NonNullable<T>;
}

// An update that matches no row means the person is not allowed to do it
function mustChange(result: { data: Row[] | null; error: any }): Row {
  const rows = must(result);
  if (rows.length === 0) throw { code: 'P0001', message: 'You are not allowed to change this.' };
  return rows[0];
}

async function myId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw { code: 'P0001', message: 'Please log in again.' };
  return data.session.user.id;
}

const pageUrl = (path: string) => `${window.location.origin}${path}`;

// ---------- Login ----------
export async function getAccount(): Promise<Account | null> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  const base = { id: user.id, email: user.email || '' };

  if (must(await supabase.rpc('am_i_admin'))) return { ...base, role: 'admin' };
  const garage = await supabase.from('garages').select('id').eq('id', user.id).maybeSingle();
  if (garage.error) throw garage.error;
  if (garage.data) return { ...base, role: 'garage' };
  const driver = await supabase.from('driver_profiles').select('id').eq('id', user.id).maybeSingle();
  if (driver.error) throw driver.error;
  return { ...base, role: driver.data ? 'driver' : null };
}

export async function signIn(email: string, password: string, role: AccountRole): Promise<Account> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  const account = await getAccount();
  if (!account || account.role !== role) {
    await signOut();
    throw { code: 'P0001', message: `This is not ${role === 'admin' ? 'an admin' : `a ${role}`} account.` };
  }
  return account;
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' });
}

export async function signUpDriver(input: {
  email: string;
  password: string;
  name: string;
  phone: string;
  nic?: string;
}): Promise<void> {
  const { error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: pageUrl('/motorist'),
      data: {
        account_type: 'driver',
        name: input.name.trim(),
        phone: normalizePhone(input.phone),
        nic: input.nic?.trim() || '',
      },
    },
  });
  if (error) throw error;
}

export async function signUpGarage(input: {
  email: string;
  password: string;
  name: string;
  businessName: string;
  phone: string;
  nic: string;
  city: string;
  lat: number;
  lng: number;
  tier: string;
}): Promise<void> {
  const { error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: pageUrl('/mechanic'),
      data: {
        account_type: 'garage',
        name: input.name.trim(),
        business_name: input.businessName.trim(),
        phone: normalizePhone(input.phone),
        nic: input.nic.trim(),
        city: input.city,
        lat: input.lat,
        lng: input.lng,
        tier: input.tier,
      },
    },
  });
  if (error) throw error;
}

export async function resendConfirmation(email: string, path: '/motorist' | '/mechanic'): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { emailRedirectTo: pageUrl(path) },
  });
  if (error) throw error;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: pageUrl('/reset-password'),
  });
  if (error) throw error;
}

export async function updatePassword(newPassword: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

// ---------- Mapping database rows to the types the pages already use ----------
const toEmployee = (e: Row): Employee => ({ id: e.id, name: e.name, phone: e.phone, role: e.role });

function toMechanic(g: Row, jobs: Map<string, number>, staff: Row[] = [], secret?: Row): Mechanic {
  const activeJobs = jobs.get(g.id) || 0;
  return {
    id: g.id,
    name: g.owner_name,
    businessName: g.business_name,
    city: g.city,
    lat: Number(g.lat),
    lng: Number(g.lng),
    phone: g.phone,
    tier: g.tier,
    radius: Number(g.radius),
    maxCapacity: Number(g.max_capacity),
    status: g.status,
    isOpen: g.is_open,
    isAvailable: g.is_open && activeJobs < Number(g.max_capacity),
    activeJobs,
    employees: staff.filter((s) => s.garage_id === g.id).map(toEmployee),
    nic: secret?.nic || '',
    email: secret?.email || '',
    pendingLocation: (secret?.pending_location as PendingLocationRequest | null) || undefined,
  };
}

const toIncident = (r: Row): SecureIncident => ({
  id: r.id,
  category: r.category,
  lat: Number(r.lat),
  lng: Number(r.lng),
  status: r.status,
  baseTariff: Number(r.base_tariff),
  flatFee: Number(r.flat_fee),
  perKmRate: Number(r.per_km_rate),
  distanceFee: Number(r.distance_fee),
  platformFee: Number(r.platform_fee),
  distanceKm: Number(r.distance_km),
  timestamp: r.created_at,
  mechanicId: r.garage_id,
  driverName: r.driver_name,
  driverPhone: r.driver_phone,
  assignedEmployee: r.assigned_staff || undefined,
  cancellationReason: r.cancellation_reason || undefined,
  cancelledBy: r.cancelled_by || undefined,
});

async function activeJobs(): Promise<Map<string, number>> {
  const rows = must(await supabase.rpc('garage_active_jobs')) as Row[];
  return new Map(rows.map((r) => [r.garage_id, Number(r.active_jobs)]));
}

// ---------- Everyone ----------
export async function fetchApprovedGarages(): Promise<Mechanic[]> {
  const [rows, jobs] = await Promise.all([
    supabase.from('garages').select('*').eq('status', 'Approved'),
    activeJobs(),
  ]);
  return must(rows).map((g: Row) => toMechanic(g, jobs));
}

export async function fetchPlans(): Promise<SubscriptionPlan[]> {
  return must(await supabase.from('plans').select('*').order('price')).map((p: Row) => ({
    id: p.id,
    name: p.name,
    price: Number(p.price),
    radius: Number(p.radius),
    maxCapacity: Number(p.max_capacity),
    features: p.features || [],
  }));
}

export async function fetchSettings(): Promise<PriceSettings> {
  const s: Row = must(await supabase.from('app_settings').select('*').eq('id', 1).single());
  return { flatRate: Number(s.flat_rate), perKmRate: Number(s.per_km_rate), platformFee: Number(s.platform_fee) };
}

export async function fetchReviews(): Promise<FeedbackItem[]> {
  const rows = must(await supabase.from('reviews').select('*').order('created_at', { ascending: false }));
  return rows.map((r: Row) => ({
    id: r.id,
    incidentId: r.request_id,
    mechanicId: r.garage_id,
    driverName: r.driver_name,
    rating: r.rating,
    tags: r.tags || [],
    comment: r.comment,
    createdAt: r.created_at,
  }));
}

// A driver sees their own requests, a garage sees requests sent to it, an admin sees all
export async function fetchRequests(): Promise<SecureIncident[]> {
  const rows = must(await supabase.from('service_requests').select('*').order('created_at', { ascending: false }));
  return rows.map(toIncident);
}

export async function updateRequestStatus(
  requestId: string,
  status: Incident['status'],
  extra: { assignedEmployee?: Employee; cancellationReason?: string } = {}
): Promise<SecureIncident> {
  const change: Row = { status };
  if (extra.assignedEmployee) change.assigned_staff = extra.assignedEmployee;
  if (extra.cancellationReason) change.cancellation_reason = extra.cancellationReason.slice(0, 300);
  return toIncident(
    mustChange(await supabase.from('service_requests').update(change).eq('id', requestId).select())
  );
}

export interface RoadHazard {
  lat: number;
  lng: number;
  category: string;
  reportedAt: string;
}

// Other people's active breakdowns: only a rough place, never a name or phone number
export async function fetchRoadHazards(): Promise<RoadHazard[]> {
  const rows = must(await supabase.rpc('road_hazards')) as Row[];
  return rows.map((h) => ({ lat: Number(h.lat), lng: Number(h.lng), category: h.category, reportedAt: h.reported_at }));
}

// ---------- Driver ----------
export async function fetchMyDriverProfile(): Promise<Driver> {
  const d: Row = must(await supabase.from('driver_profiles').select('*').eq('id', await myId()).single());
  return { id: d.id, name: d.name, mobile: d.phone, nic: d.nic || '' };
}

// The database works out the price, distance and driver details
export async function createRequest(input: {
  garageId: string;
  category: string;
  lat: number;
  lng: number;
}): Promise<SecureIncident> {
  const row = must(
    await supabase
      .from('service_requests')
      .insert({
        driver_id: await myId(),
        garage_id: input.garageId,
        category: input.category,
        lat: input.lat,
        lng: input.lng,
      })
      .select()
      .single()
  );
  return toIncident(row);
}

export async function submitReview(input: {
  requestId: string;
  garageId: string;
  rating: number;
  tags: string[];
  comment: string;
}): Promise<void> {
  const { error } = await supabase.from('reviews').insert({
    request_id: input.requestId,
    garage_id: input.garageId,
    rating: input.rating,
    tags: input.tags,
    comment: input.comment.trim().slice(0, 500),
  });
  if (error) throw error;
}

// ---------- Garage ----------
export async function fetchMyGarage(): Promise<Mechanic> {
  const id = await myId();
  const [garage, secret, staff, jobs] = await Promise.all([
    supabase.from('garages').select('*').eq('id', id).single(),
    supabase.from('garage_private').select('*').eq('garage_id', id).single(),
    supabase.from('garage_staff').select('*').eq('garage_id', id).order('created_at'),
    activeJobs(),
  ]);
  return toMechanic(must(garage), jobs, must(staff), must(secret));
}

export async function setMyGarageOpen(isOpen: boolean): Promise<void> {
  mustChange(await supabase.from('garages').update({ is_open: isOpen }).eq('id', await myId()).select());
}

// Pass null to cancel the request
export async function requestLocationChange(request: PendingLocationRequest | null): Promise<void> {
  mustChange(
    await supabase.from('garage_private').update({ pending_location: request }).eq('garage_id', await myId()).select()
  );
}

export async function addStaff(input: Omit<Employee, 'id'>): Promise<Employee> {
  const row = must(
    await supabase
      .from('garage_staff')
      .insert({
        garage_id: await myId(),
        name: input.name.trim(),
        phone: normalizePhone(input.phone),
        role: input.role,
      })
      .select()
      .single()
  );
  return toEmployee(row);
}

export async function updateStaff(staffId: string, input: Omit<Employee, 'id'>): Promise<void> {
  mustChange(
    await supabase
      .from('garage_staff')
      .update({ name: input.name.trim(), phone: normalizePhone(input.phone), role: input.role })
      .eq('id', staffId)
      .select()
  );
}

export async function deleteStaff(staffId: string): Promise<void> {
  mustChange(await supabase.from('garage_staff').delete().eq('id', staffId).select());
}

// ---------- Admin ----------
export async function fetchAllGarages(): Promise<Mechanic[]> {
  const [garages, secrets, staff, jobs] = await Promise.all([
    supabase.from('garages').select('*').order('created_at', { ascending: false }),
    supabase.from('garage_private').select('*'),
    supabase.from('garage_staff').select('*').order('created_at'),
    activeJobs(),
  ]);
  const secretById = new Map(must(secrets).map((s: Row) => [s.garage_id, s]));
  const staffRows = must(staff);
  return must(garages).map((g: Row) => toMechanic(g, jobs, staffRows, secretById.get(g.id)));
}

export async function fetchAllDrivers(): Promise<Driver[]> {
  const rows = must(await supabase.from('driver_profiles').select('*').order('created_at', { ascending: false }));
  return rows.map((d: Row) => ({ id: d.id, name: d.name, mobile: d.phone, nic: d.nic || '' }));
}

export async function adminUpdateGarage(
  garageId: string,
  change: Partial<Pick<Mechanic, 'status' | 'tier' | 'radius' | 'maxCapacity'>>
): Promise<void> {
  const row: Row = {};
  if (change.status !== undefined) row.status = change.status;
  if (change.tier !== undefined) row.tier = change.tier;
  if (change.radius !== undefined) row.radius = change.radius;
  if (change.maxCapacity !== undefined) row.max_capacity = change.maxCapacity;
  mustChange(await supabase.from('garages').update(row).eq('id', garageId).select());
}

export async function adminDecideLocation(
  garageId: string,
  request: PendingLocationRequest,
  approve: boolean
): Promise<void> {
  if (approve) {
    mustChange(
      await supabase
        .from('garages')
        .update({ city: request.city, lat: request.lat, lng: request.lng })
        .eq('id', garageId)
        .select()
    );
  }
  mustChange(
    await supabase.from('garage_private').update({ pending_location: null }).eq('garage_id', garageId).select()
  );
}

export async function adminDeleteGarage(garageId: string): Promise<void> {
  mustChange(await supabase.from('garages').delete().eq('id', garageId).select());
}

export async function adminSavePlan(plan: SubscriptionPlan): Promise<void> {
  mustChange(
    await supabase
      .from('plans')
      .upsert({
        id: plan.id,
        name: plan.name.trim(),
        price: plan.price,
        radius: plan.radius,
        max_capacity: plan.maxCapacity || 3,
        features: plan.features,
      })
      .select()
  );
}

export async function adminDeletePlan(planId: string): Promise<void> {
  mustChange(await supabase.from('plans').delete().eq('id', planId).select());
}

export async function adminSaveSettings(settings: PriceSettings): Promise<void> {
  mustChange(
    await supabase
      .from('app_settings')
      .update({
        flat_rate: settings.flatRate,
        per_km_rate: settings.perKmRate,
        platform_fee: settings.platformFee,
      })
      .eq('id', 1)
      .select()
  );
}

// ---------- React helpers ----------
// The logged-in account, kept up to date. "loading" is true until the first check finishes.
export function useAccount() {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const newest = useRef<Promise<void>>(Promise.resolve());
  const checks = useRef(0);

  // If a newer check starts meanwhile, the older one waits for it, so the caller always sees the final answer
  const refresh = useCallback((): Promise<void> => {
    const call = ++checks.current;
    newest.current = (async () => {
      let next: Account | null | undefined;
      try {
        next = await getAccount();
      } catch (err) {
        // A short internet problem must not log the person out
        console.error('Account check failed:', friendlyError(err));
      }
      if (call !== checks.current) return newest.current;
      if (next !== undefined) {
        const found = next;
        // Keep the same object when nothing changed, so the page does not redraw
        setAccount((prev) => (prev?.id === found?.id && prev?.role === found?.role ? prev : found));
      }
      setLoading(false);
    })();
    return newest.current;
  }, []);

  useEffect(() => {
    // setTimeout avoids calling Supabase from inside its own auth callback, which can freeze it
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== 'TOKEN_REFRESHED') setTimeout(refresh, 0);
    });
    return () => data.subscription.unsubscribe();
  }, [refresh]);

  return { account, loading, refresh };
}

// Loads data now and again every few seconds. It rests while the tab is hidden, unless evenWhenHidden is true
export function useLiveData<T>(load: () => Promise<T>, initial: T, enabled = true, everyMs = 5000, evenWhenHidden = false) {
  const [data, setData] = useState<T>(initial);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const loadRef = useRef(load);
  const latest = useRef(0);

  useEffect(() => {
    loadRef.current = load;
  });

  const reload = useCallback(async () => {
    const call = ++latest.current;
    try {
      const next = await loadRef.current();
      if (call === latest.current) {
        setData(next);
        setLoaded(true);
        setError(null);
      }
    } catch (err) {
      if (call === latest.current) setError(friendlyError(err));
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const first = setTimeout(reload, 0);
    const timer = setInterval(() => {
      if (evenWhenHidden || !document.hidden) reload();
    }, everyMs);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      latest.current++; // ignore answers that arrive after leaving
    };
  }, [enabled, everyMs, evenWhenHidden, reload]);

  return { data, error, loaded, reload };
}
