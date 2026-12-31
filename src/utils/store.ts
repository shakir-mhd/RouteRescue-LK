// Shared types, regions and small helpers. All data access is in secureApi.ts.

export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export interface Employee {
  id: string | number;
  name: string;
  phone: string;
  role: string;
}

export interface PendingLocationRequest {
  city: string;
  lat: number;
  lng: number;
  requestedAt: string;
}

export interface Mechanic {
  id: number | string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  tier: string;
  radius: number;
  phone: string;
  email?: string;
  status: 'Approved' | 'Pending' | 'Rejected' | 'Blocked' | 'Revoked';
  businessName: string;
  nic: string;
  isAvailable?: boolean;
  isOpen?: boolean;
  employees: Employee[];
  activeJobs?: number;
  maxCapacity?: number;
  pendingLocation?: PendingLocationRequest;
}

export interface Driver {
  id: string;
  name: string;
  mobile: string;
  nic: string;
}

export interface Incident {
  id: string;
  category: string;
  lat: number;
  lng: number;
  status: 'Request Sent' | 'Mechanic Assigned' | 'Mechanic En Route' | 'On-Site Repair' | 'Resolved' | 'Cancelled';
  baseTariff: number;
  timestamp: string;
  mechanicId: string | number;
  distanceKm: number;
  driverName?: string;
  driverPhone?: string;
  assignedEmployee?: {
    id?: string | number;
    name: string;
    phone: string;
    role: string;
  };
  cancellationReason?: string;
  cancelledBy?: 'driver' | 'mechanic' | 'admin';
}

export interface TierColorScheme {
  name: string;
  pinBg: string;
  hexColor: string;
  ringFill: string;
  ringStroke: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  iconSymbol: string;
}

export function normalizeTierName(rawTier?: string): string {
  if (!rawTier) return 'Bronze';
  const t = rawTier.trim().toLowerCase();
  if (t === 'gold' || t.includes('gold') || t.includes('pro') || t.includes('enterprise') || t.includes('vip') || t.includes('ultra')) {
    return 'Gold';
  }
  if (t === 'silver' || t.includes('silver') || t.includes('premium') || t.includes('starter') || t.includes('standard')) {
    return 'Silver';
  }
  return 'Bronze';
}

export function getTierColorScheme(tierRaw?: string): TierColorScheme {
  const norm = normalizeTierName(tierRaw);

  if (norm === 'Gold') {
    return {
      name: tierRaw || 'Gold',
      pinBg: 'bg-amber-500',
      hexColor: '#f59e0b',
      ringFill: '#f59e0b1a',
      ringStroke: '#f59e0b',
      badgeBg: 'bg-amber-500/20',
      badgeText: 'text-amber-400',
      badgeBorder: 'border-amber-500/40',
      iconSymbol: '👑',
    };
  } else if (norm === 'Silver') {
    return {
      name: tierRaw || 'Silver',
      pinBg: 'bg-slate-400',
      hexColor: '#94a3b8',
      ringFill: '#94a3b81a',
      ringStroke: '#94a3b8',
      badgeBg: 'bg-slate-400/20',
      badgeText: 'text-slate-200',
      badgeBorder: 'border-slate-400/40',
      iconSymbol: '🛡️',
    };
  } else {
    // Bronze Tier
    return {
      name: tierRaw || 'Bronze',
      pinBg: 'bg-amber-700',
      hexColor: '#d97706',
      ringFill: '#d977061a',
      ringStroke: '#d97706',
      badgeBg: 'bg-amber-700/20',
      badgeText: 'text-amber-500',
      badgeBorder: 'border-amber-700/40',
      iconSymbol: '🥉',
    };
  }
}

export interface FeedbackItem {
  id: string;
  incidentId: string;
  mechanicId: string | number;
  driverName: string;
  driverPhone?: string;
  rating: number; // 1 to 5
  tags?: string[];
  comment?: string;
  createdAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  radius: number;
  maxCapacity?: number;
  features: string[];
}

export interface SriLankanRegion {
  name: string;
  coords: [number, number];
}

export const SRI_LANKA_REGIONS: SriLankanRegion[] = [
  { name: 'Colombo Region', coords: [6.9271, 79.8612] },
  { name: 'Gampaha Region', coords: [7.0840, 79.9930] },
  { name: 'Kalutara Region', coords: [6.5854, 79.9607] },
  { name: 'Kandy Region', coords: [7.2906, 80.6337] },
  { name: 'Matale Region', coords: [7.4675, 80.6234] },
  { name: 'Nuwara Eliya Region', coords: [6.9497, 80.7891] },
  { name: 'Galle Region', coords: [6.0535, 80.2210] },
  { name: 'Matara Region', coords: [5.9549, 80.5550] },
  { name: 'Hambantota Region', coords: [6.1247, 81.1185] },
  { name: 'Jaffna Region', coords: [9.6615, 80.0255] },
  { name: 'Kilinochchi Region', coords: [9.3803, 80.3770] },
  { name: 'Mannar Region', coords: [8.9810, 79.9044] },
  { name: 'Vavuniya Region', coords: [8.7542, 80.4982] },
  { name: 'Mullaitivu Region', coords: [9.2671, 80.8142] },
  { name: 'Batticaloa Region', coords: [7.7310, 81.6747] },
  { name: 'Ampara Region', coords: [7.2912, 81.6724] },
  { name: 'Trincomalee Region', coords: [8.5874, 81.2152] },
  { name: 'Kurunegala Region', coords: [7.4863, 80.3647] },
  { name: 'Puttalam Region', coords: [8.0362, 79.8283] },
  { name: 'Anuradhapura Region', coords: [8.3114, 80.4037] },
  { name: 'Polonnaruwa Region', coords: [7.9403, 81.0188] },
  { name: 'Badulla Region', coords: [6.9934, 81.0550] },
  { name: 'Monaragala Region', coords: [6.8718, 81.3487] },
  { name: 'Ratnapura Region', coords: [6.6828, 80.4014] },
  { name: 'Kegalle Region', coords: [7.2513, 80.3464] },
  { name: 'Negombo Region', coords: [7.2008, 79.8737] },
  { name: 'SLTC Padukka Campus', coords: [6.8524, 80.0934] },
  { name: 'Malabe / Kaduwela', coords: [6.9061, 79.9647] },
];
