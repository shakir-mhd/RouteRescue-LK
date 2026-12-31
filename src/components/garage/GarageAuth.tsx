'use client';

import React, { useState } from 'react';
import AuthForm from '@/components/AuthForm';
import type { LoginProps } from '@/components/RoleGate';
import { Field } from '@/components/ui';
import type { SubscriptionPlan } from '@/utils/store';
import { fetchPlans, inSriLanka, isValidNic, signUpGarage, useLiveData } from '@/utils/secureApi';
import LocationPicker, { FIRST_PLACE } from './LocationPicker';

const stop = (message: string) => ({ code: 'P0001', message });

export default function GarageAuth(props: LoginProps) {
  const plans = useLiveData<SubscriptionPlan[]>(fetchPlans, [], true, 300000);
  const [businessName, setBusinessName] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [nic, setNic] = useState('');
  const [place, setPlace] = useState(FIRST_PLACE);
  const [chosenTier, setChosenTier] = useState('');
  const tier = chosenTier || plans.data[0]?.name || '';

  const submit = async (email: string, password: string) => {
    if (!isValidNic(nic)) throw stop('Please enter a valid NIC, like 199012345678 or 901234567V.');
    if (!inSriLanka(place.lat, place.lng)) throw stop('Please place the pin inside Sri Lanka.');
    if (!tier) throw stop('The plans have not loaded yet. Please check your internet and try again.');
    await signUpGarage({ email, password, name, businessName, phone, nic, tier, ...place });
  };

  return (
    <AuthForm
      {...props}
      role="garage"
      title="Garage login"
      subtitle="See and accept rescue requests"
      signup={{
        title: 'Register your garage',
        subtitle: 'An admin checks every new garage',
        confirmPath: '/mechanic',
        submit,
        fields: (
          <>
            <Field label="Garage name" autoComplete="organization" required maxLength={120} value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
            <Field label="Owner's full name" autoComplete="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
            <Field label="Phone number" hint="Drivers use this to call you" type="tel" autoComplete="tel" placeholder="077 123 4567" required value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Field label="Owner's NIC" hint="Only you and the admin can see this" autoComplete="off" required value={nic} onChange={(e) => setNic(e.target.value)} />
            <LocationPicker place={place} onChange={setPlace} />
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium text-slate-300">Plan</legend>
              {plans.error && <p className="text-sm text-red-300">{plans.error}</p>}
              {plans.data.map((p) => (
                <label
                  key={p.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-700 p-3 has-checked:border-accent-orange has-checked:bg-accent-orange/10"
                >
                  <input type="radio" name="plan" checked={tier === p.name} onChange={() => setChosenTier(p.name)} className="accent-accent-orange" />
                  <span className="flex-grow">
                    <span className="block text-sm font-semibold">{p.name}</span>
                    <span className="block text-xs text-slate-400">Up to {p.radius} km away, {p.maxCapacity} jobs at once</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <strong className="block text-sm text-amber-300">LKR {p.price.toLocaleString()}</strong>
                    <span className="block text-xs text-slate-400">per month</span>
                  </span>
                </label>
              ))}
            </fieldset>
          </>
        ),
      }}
    />
  );
}
