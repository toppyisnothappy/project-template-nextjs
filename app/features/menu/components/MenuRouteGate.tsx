'use client';

import React from 'react';
import { useMenuOS } from '../../../context/MenuOSContext';
import PageSimulator from './PageSimulator';

interface MenuRouteGateProps {
  itemId: number;
  children?: React.ReactNode;
}

export default function MenuRouteGate({ itemId, children }: MenuRouteGateProps) {
  const {
    activeUser,
    groups,
    groupPermissions,
    userOverrides,
    flatItems,
    setGroupPermissions,
    setUserOverrides,
  } = useMenuOS();

  const activeItem = flatItems.find(item => item.id === itemId);

  if (!activeItem) {
    return (
      <div className="p-8 text-center text-zinc-500 font-mono text-xs">
        System Error: Route node ID {itemId} not found in database registry.
      </div>
    );
  }

  return (
    <PageSimulator
      activeItem={activeItem}
      flatItems={flatItems}
      activeUser={activeUser}
      groups={groups}
      groupPermissions={groupPermissions}
      userOverrides={userOverrides}
      onUpdateGroupPermissions={setGroupPermissions}
      onUpdateUserOverrides={setUserOverrides}
    >
      {children}
    </PageSimulator>
  );
}
