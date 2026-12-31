'use client';

import React from 'react';
import DriverAuth from '@/components/driver/DriverAuth';
import DriverDashboard from '@/components/driver/DriverDashboard';
import MechanicRobotChat from '@/components/MechanicRobotChat';
import RoleGate from '@/components/RoleGate';

export default function MotoristPage() {
  return (
    <RoleGate role="driver" login={DriverAuth}>
      {(account) => (
        <>
          <DriverDashboard key={account.id} />
          <MechanicRobotChat userRole="driver" />
        </>
      )}
    </RoleGate>
  );
}
