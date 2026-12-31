'use client';

import React, { useState } from 'react';
import AuthForm from '@/components/AuthForm';
import type { LoginProps } from '@/components/RoleGate';
import { Field } from '@/components/ui';
import { signUpDriver } from '@/utils/secureApi';

export default function DriverAuth(props: LoginProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  return (
    <AuthForm
      {...props}
      role="driver"
      title="Driver login"
      subtitle="Log in to request roadside help"
      signup={{
        title: 'Create a driver account',
        subtitle: 'It takes about one minute',
        confirmPath: '/motorist',
        submit: (email, password) => signUpDriver({ email, password, name, phone }),
        fields: (
          <>
            <Field label="Full name" autoComplete="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
            <Field
              label="Mobile number"
              hint="The garage uses this to call you"
              type="tel"
              autoComplete="tel"
              placeholder="077 123 4567"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </>
        ),
      }}
    />
  );
}
