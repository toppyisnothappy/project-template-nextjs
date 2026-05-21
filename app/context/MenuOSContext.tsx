'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { MenuItem, MenuConfig } from '../features/menu/types';
import { User, Group, GroupPermissions, UserOverrides } from '../features/permissions/types';
import { defaultDbMenuItems, defaultMenus } from '../features/menu/data';
import {
  defaultUsers,
  defaultGroups,
  defaultGroupPermissions,
  defaultUserOverrides,
  evaluateMenuAccess,
} from '../features/permissions/data';

interface MenuOSContextProps {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  flatItems: MenuItem[];
  setFlatItems: React.Dispatch<React.SetStateAction<MenuItem[]>>;
  activeItemId: number;
  setActiveItemId: (id: number) => void;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  groups: Group[];
  setGroups: React.Dispatch<React.SetStateAction<Group[]>>;
  groupPermissions: GroupPermissions;
  setGroupPermissions: React.Dispatch<React.SetStateAction<GroupPermissions>>;
  userOverrides: UserOverrides;
  setUserOverrides: React.Dispatch<React.SetStateAction<UserOverrides>>;
  activeSimulatedUserId: string;
  setActiveSimulatedUserId: (id: string) => void;
  menus: MenuConfig[];
  setMenus: React.Dispatch<React.SetStateAction<MenuConfig[]>>;
  activeMenuId: string;
  setActiveMenuId: (id: string) => void;
  selectedMenuIdForEdit: string;
  setSelectedMenuIdForEdit: (id: string) => void;

  // Active simulated user derived context
  activeUser: User;

  // Actions / Handlers
  handleLoginSuccess: (user: User) => void;
  handleRegisterSuccess: (newUser: User) => void;
  handleLogout: () => void;
  handleAddMenuItem: (item: MenuItem) => void;
  handleUpdateMenuItem: (id: number, updated: MenuItem) => void;
  handleDeleteMenuItem: (id: number) => void;
  handleCreateMenu: (newMenu: MenuConfig) => void;
  handleUpdateMenu: (id: string, updated: MenuConfig) => void;
  handleDeleteMenu: (id: string) => void;
}

const MenuOSContext = createContext<MenuOSContextProps | undefined>(undefined);

export function MenuOSProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);

  // Session Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Menu OS Hierarchy States
  const [flatItems, _setFlatItems] = useState<MenuItem[]>([]);
  const [activeItemId, setActiveItemId] = useState<number>(1);

  // Secure OS Permissions States
  const [users, _setUsers] = useState<User[]>([]);
  const [groups, _setGroups] = useState<Group[]>([]);
  const [groupPermissions, _setGroupPermissions] = useState<GroupPermissions>({});
  const [userOverrides, _setUserOverrides] = useState<UserOverrides>({});
  const [activeSimulatedUserId, setActiveSimulatedUserId] = useState<string>('');

  // Multi-menu Configurations state
  const [menus, _setMenus] = useState<MenuConfig[]>([]);
  const [activeMenuId, setActiveMenuId] = useState<string>('menu-main');
  const [selectedMenuIdForEdit, setSelectedMenuIdForEdit] = useState<string>('menu-main');

  // Central DB Sync Helper
  const syncToDB = async (type: string, data: any) => {
    try {
      const res = await fetch('/api/db/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': activeSimulatedUserId || 'system',
        },
        body: JSON.stringify({ type, data }),
      });
      if (!res.ok) {
        console.error('Failed to sync to SQLite database:', type);
      }
    } catch (err) {
      console.error('Error in syncToDB:', err);
    }
  };

  // State wrappers for raw setters to automatically synchronize with SQLite
  const setUsers: React.Dispatch<React.SetStateAction<User[]>> = (value) => {
    _setUsers(prev => {
      const nextVal = typeof value === 'function' ? (value as any)(prev) : value;
      syncToDB('SET_USERS', nextVal);
      return nextVal;
    });
  };

  const setGroups: React.Dispatch<React.SetStateAction<Group[]>> = (value) => {
    _setGroups(prev => {
      const nextVal = typeof value === 'function' ? (value as any)(prev) : value;
      syncToDB('SET_GROUPS', nextVal);
      return nextVal;
    });
  };

  const setGroupPermissions: React.Dispatch<React.SetStateAction<GroupPermissions>> = (value) => {
    _setGroupPermissions(prev => {
      const nextVal = typeof value === 'function' ? (value as any)(prev) : value;
      syncToDB('SET_GROUP_PERMISSIONS', nextVal);
      return nextVal;
    });
  };

  const setUserOverrides: React.Dispatch<React.SetStateAction<UserOverrides>> = (value) => {
    _setUserOverrides(prev => {
      const nextVal = typeof value === 'function' ? (value as any)(prev) : value;
      syncToDB('SET_USER_OVERRIDES', nextVal);
      return nextVal;
    });
  };

  // State hydration on mount
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        const res = await fetch('/api/db/sync');
        const data = await res.json();
        if (data.success && active) {
          _setMenus(data.menus);
          _setFlatItems(data.flatItems);
          _setUsers(data.users);
          _setGroups(data.groups);
          _setGroupPermissions(data.groupPermissions);
          _setUserOverrides(data.userOverrides);
          
          if (data.users && data.users.length > 0) {
            const defaultUser = data.users.find((u: any) => u.id === 'usr-toppy') || data.users[0];
            setActiveSimulatedUserId(defaultUser.id);
          }
        }
      } catch (err) {
        console.error('Failed to hydrate state from SQLite:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Derive active simulated user context with bulletproof fallback
  const activeUser = users.find(u => u.id === activeSimulatedUserId) || users[0] || {
    id: '',
    name: 'Loading...',
    email: '',
    groupIds: [],
    avatarColor: 'zinc',
    password: ''
  };

  // Auto-reset activeMenuId and activeItemId if active user has no permission
  useEffect(() => {
    if (loading || users.length === 0) return;

    // 1. Check if the active menu is allowed for the active user
    const activeMenuItems = flatItems.filter(item => (item.menuId || 'menu-main') === activeMenuId);
    let currentMenuHasAllowedItems = activeMenuItems.length === 0; // empty menu is allowed
    
    if (activeMenuItems.length > 0) {
      currentMenuHasAllowedItems = activeMenuItems.some(item => {
        const access = evaluateMenuAccess(item.id, activeUser, groups, groupPermissions, userOverrides, flatItems);
        return access === 'granted';
      });
    }

    let targetMenuId = activeMenuId;

    if (!currentMenuHasAllowedItems) {
      // Find first menu that the user has permission to
      const fallbackMenu = menus.find(m => {
        const items = flatItems.filter(item => (item.menuId || 'menu-main') === m.id);
        if (items.length === 0) return true;
        return items.some(item => {
          const access = evaluateMenuAccess(item.id, activeUser, groups, groupPermissions, userOverrides, flatItems);
          return access === 'granted';
        });
      });
      if (fallbackMenu) {
        targetMenuId = fallbackMenu.id;
        setActiveMenuId(fallbackMenu.id);
      }
    }

    // 2. Check if the activeItemId is allowed and belongs to the correct (potentially updated) menu config
    const activeItemsForTargetMenu = flatItems.filter(item => (item.menuId || 'menu-main') === targetMenuId);
    const isCurrentItemAllowed = activeItemsForTargetMenu.some(item => {
      if (item.id !== activeItemId) return false;
      const access = evaluateMenuAccess(item.id, activeUser, groups, groupPermissions, userOverrides, flatItems);
      return access === 'granted';
    });

    if (!isCurrentItemAllowed) {
      // Find first allowed item in the target menu configuration
      const firstAllowed = activeItemsForTargetMenu.find(item => {
        const access = evaluateMenuAccess(item.id, activeUser, groups, groupPermissions, userOverrides, flatItems);
        return access === 'granted';
      });

      if (firstAllowed) {
        setActiveItemId(firstAllowed.id);
      } else {
        // Fallback to any allowed item in flatItems
        const anyAllowed = flatItems.find(item => {
          const access = evaluateMenuAccess(item.id, activeUser, groups, groupPermissions, userOverrides, flatItems);
          return access === 'granted';
        });
        if (anyAllowed) {
          setActiveItemId(anyAllowed.id);
        }
      }
    }
  }, [activeSimulatedUserId, groupPermissions, userOverrides, flatItems, activeMenuId, activeItemId, activeUser, groups, menus, loading, users]);

  // Auth Action Handlers
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setActiveSimulatedUserId(user.id);
  };

  const handleRegisterSuccess = (newUser: User) => {
    setUsers(prev => [...prev, newUser]);
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  // CRUD Handler: Add Menu Item
  const handleAddMenuItem = (item: MenuItem) => {
    _setFlatItems(prev => {
      const nextVal = [...prev, item];
      syncToDB('SET_MENU_ITEMS', nextVal);
      return nextVal;
    });
  };

  // CRUD Handler: Update Menu Item
  const handleUpdateMenuItem = (id: number, updated: MenuItem) => {
    _setFlatItems(prev => {
      const nextVal = prev.map(item => item.id === id ? updated : item);
      syncToDB('SET_MENU_ITEMS', nextVal);
      return nextVal;
    });
  };

  // CRUD Handler: Delete Menu Item (recursively cascades to delete descendants)
  const handleDeleteMenuItem = (id: number) => {
    const getDescendantIds = (nodeId: number): number[] => {
      const children = flatItems.filter(item => item.parentId === nodeId);
      return [
        nodeId,
        ...children.flatMap(child => getDescendantIds(child.id))
      ];
    };

    const deleteIds = getDescendantIds(id);
    _setFlatItems(prev => {
      const nextVal = prev.filter(item => !deleteIds.includes(item.id));
      syncToDB('SET_MENU_ITEMS', nextVal);
      return nextVal;
    });
    
    // Fallback active item if deleted
    if (deleteIds.includes(activeItemId)) {
      const remainingItems = flatItems.filter(
        item => !deleteIds.includes(item.id) && (item.menuId || 'menu-main') === activeMenuId
      );
      if (remainingItems.length > 0) {
        setActiveItemId(remainingItems[0].id);
      } else {
        const anyRemaining = flatItems.filter(item => !deleteIds.includes(item.id));
        if (anyRemaining.length > 0) {
          setActiveItemId(anyRemaining[0].id);
        } else {
          setActiveItemId(1);
        }
      }
    }
  };

  // CRUD Handlers for Menu configurations
  const handleCreateMenu = (newMenu: MenuConfig) => {
    _setMenus(prev => {
      const nextVal = [...prev, newMenu];
      syncToDB('SET_MENUS', nextVal);
      return nextVal;
    });
  };

  const handleUpdateMenu = (id: string, updated: MenuConfig) => {
    _setMenus(prev => {
      const nextVal = prev.map(m => m.id === id ? updated : m);
      syncToDB('SET_MENUS', nextVal);
      return nextVal;
    });
  };

  const handleDeleteMenu = (id: string) => {
    if (id === 'menu-main') return; // Restriction: cannot delete main navigation menu
    
    _setMenus(prev => {
      const nextVal = prev.filter(m => m.id !== id);
      syncToDB('SET_MENUS', nextVal);
      return nextVal;
    });
    _setFlatItems(prev => {
      const nextVal = prev.filter(item => (item.menuId || 'menu-main') !== id);
      syncToDB('SET_MENU_ITEMS', nextVal);
      return nextVal;
    });

    // Fallback selections if active menu was deleted
    if (activeMenuId === id) {
      setActiveMenuId('menu-main');
    }
    if (selectedMenuIdForEdit === id) {
      setSelectedMenuIdForEdit('menu-main');
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#09090b]/95 backdrop-blur-md">
        <div className="relative flex flex-col items-center gap-6 p-10 max-w-md text-center rounded-2xl glass-panel glow-primary">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border-2 border-primary/20 animate-ping"></div>
            <div className="absolute inset-2 rounded-full border-2 border-primary/40 animate-pulse"></div>
            <div className="absolute inset-0 rounded-full border-t-2 border-l-2 border-primary animate-spin"></div>
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-foreground">Hydrating MenuOS Relational Registry</h2>
            <p className="text-sm text-muted-foreground">
              Synchronizing local SQLite tables (<code className="text-primary font-mono">menu_os.db</code>) and applying secure Adjacency List policies...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <MenuOSContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        flatItems,
        setFlatItems: _setFlatItems,
        activeItemId,
        setActiveItemId,
        users,
        setUsers,
        groups,
        setGroups,
        groupPermissions,
        setGroupPermissions,
        userOverrides,
        setUserOverrides,
        activeSimulatedUserId,
        setActiveSimulatedUserId,
        menus,
        setMenus: _setMenus,
        activeMenuId,
        setActiveMenuId,
        selectedMenuIdForEdit,
        setSelectedMenuIdForEdit,
        activeUser,
        handleLoginSuccess,
        handleRegisterSuccess,
        handleLogout,
        handleAddMenuItem,
        handleUpdateMenuItem,
        handleDeleteMenuItem,
        handleCreateMenu,
        handleUpdateMenu,
        handleDeleteMenu,
      }}
    >
      {children}
    </MenuOSContext.Provider>
  );
}

export function useMenuOS() {
  const context = useContext(MenuOSContext);
  if (!context) {
    throw new Error('useMenuOS must be used within a MenuOSProvider');
  }
  return context;
}
