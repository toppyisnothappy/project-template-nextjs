'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MenuItem, MenuConfig } from '../types';
import Icon from './Icon';
import { User, Group, GroupPermissions, UserOverrides } from '../../permissions/types';
import { evaluateMenuAccess } from '../../permissions/data';

interface SidebarProps {
  menuTree: MenuItem[];
  activeItemId: number;
  onSelectItem: (item: MenuItem) => void;
  
  // Permissions integration
  users: User[];
  activeUser: User;
  onSelectUser: (user: User) => void;
  groups: Group[];
  groupPermissions: GroupPermissions;
  userOverrides: UserOverrides;
  flatItems: MenuItem[];

  // Multi-menu integration
  menus: MenuConfig[];
  activeMenuId: string;
  onSelectMenu: (menuId: string) => void;

  // Session authentication integration
  currentUser: User | null;
  onLogout: () => void;
}

export default function Sidebar({
  menuTree,
  activeItemId,
  onSelectItem,
  users,
  activeUser,
  onSelectUser,
  groups,
  groupPermissions,
  userOverrides,
  flatItems,
  menus,
  activeMenuId,
  onSelectMenu,
  currentUser,
  onLogout,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [expandedItems, setExpandedItems] = useState<Record<number, boolean>>({
    2: true, // Open by default
    5: true, // Open by default
    7: true, // Open by default
  });

  // Sidebar visual state: whether to hide unauthorized menus completely or show them as locked
  const [hideUnauthorized, setHideUnauthorized] = useState(true);

  const toggleExpand = (id: number) => {
    setExpandedItems(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Helper: check access status
  const checkAccess = (itemId: number) => {
    return evaluateMenuAccess(itemId, activeUser, groups, groupPermissions, userOverrides, flatItems);
  };

  // Filter menus where user has access to at least one item
  const visibleMenus = menus.filter(m => {
    const menuItems = flatItems.filter(item => (item.menuId || 'menu-main') === m.id);
    if (menuItems.length === 0) return true; // Show empty menus so they can be configured/developed
    return menuItems.some(item => checkAccess(item.id) === 'granted');
  });

  // Helper: check if at least one visible child is allowed (so we don't show empty parents if hiding is enabled)
  const hasVisibleAuthorizedChildren = (item: MenuItem): boolean => {
    if (!item.children || item.children.length === 0) return false;
    return item.children.some(child => {
      const isAllowed = checkAccess(child.id) === 'granted';
      if (isAllowed) return true;
      if (!hideUnauthorized) return true; // if not hiding, locked children are visible
      return hasVisibleAuthorizedChildren(child);
    });
  };

  // Render menu items and submenus recursively
  const renderMenuItem = (item: MenuItem, depth: number = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = !!expandedItems[item.id];
    const isActive = activeItemId === item.id;
    
    // Evaluate permission
    const accessStatus = checkAccess(item.id);
    const isGranted = accessStatus === 'granted';

    // If hide mode is enabled and neither this nor any child is authorized, completely hide it
    if (hideUnauthorized && !isGranted) {
      // If it's a parent, check if it has any authorized children. If not, hide it.
      if (hasChildren && !hasVisibleAuthorizedChildren(item)) {
        return null;
      }
      if (!hasChildren) {
        return null;
      }
    }

    return (
      <div key={item.id} className="w-full">
        <div
          onClick={() => {
            if (hasChildren) {
              toggleExpand(item.id);
            } else {
              onSelectItem(item);
            }
          }}
          style={{ paddingLeft: `${depth * 1.25 + 0.75}rem` }}
          className={`
            flex items-center justify-between py-2.5 px-3 my-0.5 rounded-lg cursor-pointer
            transition-all duration-200 select-none group border-l-2
            ${isActive 
              ? isGranted
                ? 'bg-emerald-500/10 text-emerald-400 font-semibold border-emerald-500 glow-primary'
                : 'bg-rose-500/10 text-rose-450 border-rose-500/50'
              : !isGranted
                ? 'text-zinc-650 hover:text-zinc-400 border-transparent hover:bg-zinc-900/45'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40 border-transparent'
            }
          `}
        >
          <div className="flex items-center gap-3">
            {item.icon && (
              <Icon 
                name={item.icon} 
                className={`
                  transition-transform duration-200 group-hover:scale-110
                  ${isActive 
                    ? isGranted 
                      ? 'text-emerald-400' 
                      : 'text-rose-400'
                    : !isGranted
                      ? 'text-zinc-700'
                      : 'text-zinc-500 group-hover:text-zinc-300'
                  }
                `} 
                size={18}
              />
            )}
            <span className={`text-[13px] tracking-wide ${!isGranted ? 'line-through decoration-zinc-800 text-zinc-550' : ''}`}>
              {item.label}
            </span>
          </div>

          {/* Right trailing indicator (Lock vs Chevron) */}
          <div className="flex items-center gap-1.5">
            {!isGranted && (
              <Icon
                name="Lock"
                size={11}
                className={isActive ? 'text-rose-400' : 'text-zinc-600 group-hover:text-zinc-500'}
              />
            )}
            {hasChildren && (
              <Icon
                name="ChevronDown"
                size={13}
                className={`
                  text-zinc-500 transition-transform duration-200
                  ${isExpanded ? 'rotate-180' : ''}
                `}
              />
            )}
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="flex flex-col mt-0.5 animate-slide-in">
            {item.children!.map(child => renderMenuItem(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  // Get active group name for user
  const getUserGroupName = (user: User) => {
    if (user.groupIds.length === 0) return 'No Groups';
    const firstGroup = groups.find(g => g.id === user.groupIds[0]);
    const remaining = user.groupIds.length - 1;
    return firstGroup ? `${firstGroup.name}${remaining > 0 ? ` +${remaining}` : ''}` : 'Group Member';
  };

  return (
    <aside className="w-64 border-r border-zinc-800/80 bg-zinc-950/85 backdrop-blur-xl flex flex-col h-full select-none">
      {/* Brand Header */}
      <div className="p-6 border-b border-zinc-800/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center glow-primary">
            <Icon name="Compass" className="text-emerald-400" size={19} />
          </div>
          <div>
            <h1 className="font-bold text-zinc-100 text-sm tracking-wider uppercase">MenuOS</h1>
            <span className="text-[9px] text-emerald-400 font-mono tracking-widest">SECURE ENTITY</span>
          </div>
        </div>

        {/* Dynamic visibility toggler */}
        <button
          type="button"
          onClick={() => setHideUnauthorized(prev => !prev)}
          className={`
            p-1.5 rounded-lg border transition duration-200
            ${hideUnauthorized
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              : 'bg-zinc-900 border-zinc-800 text-zinc-550 hover:text-zinc-300'
            }
          `}
          title={hideUnauthorized ? 'Hiding unauthorized routes' : 'Showing unauthorized as locked'}
        >
          <Icon name={hideUnauthorized ? 'EyeOff' : 'Eye'} size={12} />
        </button>
      </div>

      {/* Menu Switcher Dropdown */}
      <div className="px-5 py-3 border-b border-zinc-800/60 bg-zinc-950/40">
        <label className="text-[9px] font-bold text-zinc-500 tracking-widest uppercase mb-1.5 block">
          Simulated Menu Tree
        </label>
        <div className="relative">
          <select
            value={activeMenuId}
            onChange={(e) => onSelectMenu(e.target.value)}
            className="w-full pl-3 pr-8 py-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-semibold text-zinc-200 transition focus:outline-none appearance-none cursor-pointer"
          >
            {visibleMenus.map(m => (
              <option key={m.id} value={m.id}>
                📁 {m.name}
              </option>
            ))}
          </select>
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
            <Icon name="ChevronDown" size={12} />
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-5 flex flex-col gap-1">
        <div className="px-3 mb-2 flex items-center justify-between">
          <span className="text-[10px] font-bold text-zinc-600 tracking-widest uppercase">
            Navigation Tree
          </span>
          {hideUnauthorized && (
            <span className="text-[9px] px-1 py-0.25 bg-rose-500/10 text-rose-450 border border-rose-500/20 rounded font-mono">
              Filtered
            </span>
          )}
        </div>
        
        {menuTree.map(item => renderMenuItem(item, 0))}
      </div>

      {/* Interactive Active Simulated User Selector */}
      <div className="p-4 border-t border-zinc-800/80 bg-zinc-950/70">
        <div className="text-[9px] font-bold text-zinc-600 tracking-widest uppercase mb-2 text-center">
          Active Simulated Session
        </div>
        
        <div className="relative group">
          <select
            value={activeUser.id}
            onChange={(e) => {
              const u = users.find(usr => usr.id === e.target.value);
              if (u) onSelectUser(u);
            }}
            className="w-full pl-3 pr-8 py-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-semibold text-zinc-200 transition focus:outline-none appearance-none cursor-pointer"
          >
            {users.map(u => (
              <option key={u.id} value={u.id}>
                👤 {u.name}
              </option>
            ))}
          </select>
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
            <Icon name="ChevronDown" size={12} />
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[10px] text-zinc-500 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse glow-primary"></span>
          <span>Role: {getUserGroupName(activeUser)}</span>
        </div>
      </div>

      {/* Authenticated User Session Card */}
      {currentUser && (
        <div className="p-4 border-t border-zinc-800/80 bg-zinc-950/40 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div 
                className={`
                  w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold font-mono border
                  ${currentUser.avatarColor === 'emerald' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                    currentUser.avatarColor === 'indigo' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                    currentUser.avatarColor === 'amber' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                    currentUser.avatarColor === 'rose' ? 'bg-rose-500/10 text-rose-450 border-rose-500/20' :
                    'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
                  }
                `}
              >
                {currentUser.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-zinc-200 tracking-wide line-clamp-1">{currentUser.name}</span>
                <span className="text-[9px] text-zinc-500 font-mono font-semibold">Security Session</span>
              </div>
            </div>
            
            <button
              type="button"
              onClick={onLogout}
              className="p-2 rounded-xl bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/10 hover:border-rose-500/35 text-rose-400 transition-all duration-200 active:scale-95 cursor-pointer flex items-center justify-center"
              title="Terminate Secure Session (Logout)"
            >
              <Icon name="LogOut" size={13} />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
