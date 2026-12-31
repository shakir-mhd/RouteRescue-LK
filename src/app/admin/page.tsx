'use client';

import React from 'react';
import AuthForm from '@/components/AuthForm';
import AdminDashboard from '@/components/admin/AdminDashboard';
import RoleGate, { type LoginProps } from '@/components/RoleGate';

const AdminAuth = (props: LoginProps) => (
  <AuthForm {...props} role="admin" title="Admin login" subtitle="Only for the RouteRescue team" />
);

export default function AdminPage() {
  return (
    <RoleGate role="admin" login={AdminAuth}>
      {(account) => <AdminDashboard key={account.id} email={account.email} />}
    </RoleGate>
  );
}
