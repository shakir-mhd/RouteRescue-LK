'use client';

import React from 'react';
import GarageAuth from '@/components/garage/GarageAuth';
import GarageDashboard from '@/components/garage/GarageDashboard';
import MechanicRobotChat from '@/components/MechanicRobotChat';
import RoleGate from '@/components/RoleGate';

export default function GaragePage() {
  return (
    <RoleGate role="garage" login={GarageAuth}>
      {(account) => (
        <>
          <GarageDashboard key={account.id} />
          <MechanicRobotChat userRole="mechanic" />
        </>
      )}
    </RoleGate>
  );
}
