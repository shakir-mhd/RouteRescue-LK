'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { SRI_LANKA_REGIONS } from '@/utils/store';
import { SelectField } from '@/components/ui';

const PickerMap = dynamic(() => import('@/components/GarageLocationPickerInner'), {
  ssr: false,
  loading: () => <div className="grid h-56 place-items-center rounded-2xl bg-slate-950 text-sm text-slate-400">Loading the map...</div>,
});

export interface Place {
  city: string;
  lat: number;
  lng: number;
}

export const FIRST_PLACE: Place = {
  city: SRI_LANKA_REGIONS[0].name,
  lat: SRI_LANKA_REGIONS[0].coords[0],
  lng: SRI_LANKA_REGIONS[0].coords[1],
};

export default function LocationPicker({ place, onChange }: { place: Place; onChange: (place: Place) => void }) {
  return (
    <div className="space-y-3">
      <SelectField
        label="Region"
        value={place.city}
        onChange={(e) => {
          const region = SRI_LANKA_REGIONS.find((r) => r.name === e.target.value);
          if (region) onChange({ city: region.name, lat: region.coords[0], lng: region.coords[1] });
        }}
      >
        {SRI_LANKA_REGIONS.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
      </SelectField>
      <p className="text-sm text-slate-300">Tap the map or drag the pin to your workshop.</p>
      <PickerMap location={[place.lat, place.lng]} onLocationChange={(lat, lng) => onChange({ ...place, lat, lng })} />
    </div>
  );
}
