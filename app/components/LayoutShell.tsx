'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMenuOS } from '../context/MenuOSContext';
import Sidebar from '../features/menu/components/Sidebar';
import Icon from '../features/menu/components/Icon';
import AuthScreen from '../features/auth/components/AuthScreen';
import { buildMenuTree } from '../features/menu/data';

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const {
    currentUser,
    handleLoginSuccess,
    handleRegisterSuccess,
    handleLogout,
    flatItems,
    activeItemId,
    setActiveItemId,
    users,
    activeUser,
    setActiveSimulatedUserId,
    groups,
    groupPermissions,
    userOverrides,
    menus,
    activeMenuId,
    setActiveMenuId,
    selectedMenuIdForEdit,
  } = useMenuOS();

  const pathname = usePathname();
  const router = useRouter();

  // Sync pathname changes to highlight corresponding menu items
  useEffect(() => {
    if (!pathname) return;
    const foundItem = flatItems.find(item => item.path === pathname);
    if (foundItem && foundItem.id !== activeItemId) {
      setActiveItemId(foundItem.id);
      if (foundItem.menuId && foundItem.menuId !== activeMenuId) {
        setActiveMenuId(foundItem.menuId);
      }
    }
  }, [pathname, flatItems, activeItemId, activeMenuId, setActiveItemId, setActiveMenuId]);

  // Bind global navigation callback for page simulation buttons
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__handleSelectItem = (id: number) => {
        const item = flatItems.find(i => i.id === id);
        if (item) {
          setActiveItemId(item.id);
          if (item.path) {
            router.push(item.path);
          }
        }
      };
    }
    return () => {
      if (typeof window !== 'undefined') {
        delete (window as any).__handleSelectItem;
      }
    };
  }, [flatItems, setActiveItemId, router]);

  // Convert flat list into recursive hierarchical tree for the Sidebar, filtered by activeMenuId
  const activeMenuItems = flatItems.filter(item => (item.menuId || 'menu-main') === activeMenuId);
  const menuTree = buildMenuTree(activeMenuItems);

  // Render authentic screen gate if not authenticated
  if (!currentUser) {
    return (
      <AuthScreen
        users={users}
        groups={groups}
        onLoginSuccess={handleLoginSuccess}
        onRegisterSuccess={handleRegisterSuccess}
      />
    );
  }



  const handleSelectItem = (item: any) => {
    setActiveItemId(item.id);
    if (item.path) {
      router.push(item.path);
    }
  };

  return (
    <div className="flex h-screen bg-zinc-950 font-sans text-zinc-100 overflow-hidden">
      {/* Sidebar - Left Section */}
      <Sidebar 
        menuTree={menuTree} 
        activeItemId={activeItemId} 
        onSelectItem={handleSelectItem}
        users={users}
        activeUser={activeUser}
        onSelectUser={(u) => setActiveSimulatedUserId(u.id)}
        groups={groups}
        groupPermissions={groupPermissions}
        userOverrides={userOverrides}
        flatItems={flatItems}
        menus={menus}
        activeMenuId={activeMenuId}
        onSelectMenu={setActiveMenuId}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Main Panel Content - Right Section */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-zinc-900/10">
        
        {/* Global Toolbar Header */}
        <header className="h-16 border-b border-zinc-800/80 bg-zinc-950/40 backdrop-blur-xl px-6 flex items-center justify-between z-10 select-none flex-shrink-0">
          <div className="flex items-center gap-6">
            <span className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Control Panel
            </span>
          </div>

          {/* Quick Stats Summary */}
          <div className="flex items-center gap-5 text-xs text-zinc-500 font-mono">
            <div className="flex items-center gap-1.5">
              <Icon name="Users" size={13} className="text-zinc-650" />
              <span>Simulating:</span>
              <strong className="text-emerald-400">{activeUser.name}</strong>
            </div>
            <div className="h-4 w-px bg-zinc-800" />
            <div className="flex items-center gap-1.5">
              <Icon name="Layers" size={13} className="text-zinc-600" />
              <span>Flat Rows:</span>
              <strong className="text-zinc-300">{flatItems.length}</strong>
            </div>
          </div>
        </header>

        {/* Dynamic Body Content Panel */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {children}
        </div>
      </div>
    </div>
  );
}
