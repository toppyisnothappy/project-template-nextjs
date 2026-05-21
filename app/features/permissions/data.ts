import { User, Group, GroupPermissions, UserOverrides, PermissionStatus } from './types';
import { MenuItem } from '../menu/types';

export const defaultGroups: Group[] = [
  {
    id: 'grp-admin',
    name: 'Super Administrator',
    description: 'Unrestricted master credentials across all control nodes.',
    color: 'emerald',
  },
  {
    id: 'grp-dev',
    name: 'System Developer',
    description: 'Read-write authority on code, server clusters, and logs.',
    color: 'indigo',
  },
  {
    id: 'grp-mod',
    name: 'Community Moderator',
    description: 'Read-only access to user directories and system audit logs.',
    color: 'amber',
  },
  {
    id: 'grp-guest',
    name: 'Temporary Guest',
    description: 'Minimal dashboard visuals with strict system lockouts.',
    color: 'zinc',
  },
];

export const defaultUsers: User[] = [
  {
    id: 'usr-toppy',
    name: 'Toppy Admin',
    email: 'toppy@system.local',
    groupIds: ['grp-admin'],
    avatarColor: 'emerald',
    password: 'password',
  },
  {
    id: 'usr-jane',
    name: 'Jane Developer',
    email: 'jane.d@system.local',
    groupIds: ['grp-dev'],
    avatarColor: 'indigo',
    password: 'password',
  },
  {
    id: 'usr-bob',
    name: 'Bob Moderator',
    email: 'bob@system.local',
    groupIds: ['grp-mod'],
    avatarColor: 'amber',
    password: 'password',
  },
  {
    id: 'usr-mark',
    name: 'Marketing Mark',
    email: 'mark@system.local',
    groupIds: ['grp-guest'],
    avatarColor: 'zinc',
    password: 'password',
  },
];

// Seed permissions mapping group IDs to lists of allowed menu IDs
export const defaultGroupPermissions: GroupPermissions = {
  'grp-admin': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], // Super Admin has access to everything
  'grp-dev': [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13],     // Dev has access to dashboard, users, infra (No Global Settings 6)
  'grp-mod': [1, 2, 3, 4],                 // Mod has access to dashboard and users (No infrastructure/admin)
  'grp-guest': [1],                        // Guest has dashboard access only
};

// Seed user overrides mapping user IDs to specific menu ID overrides
export const defaultUserOverrides: UserOverrides = {
  'usr-bob': {
    9: 'deny', // Explicitly deny Bob Server Instances access even if allowed by dev group
  },
};

/**
 * Evaluates access to a menu item for a given user, accounting for:
 * 1. Recursive parent menu item access check (parents must be accessible)
 * 2. Explicit user overrides (Allow / Deny / Inherit)
 * 3. Group level permissions
 */
export function evaluateMenuAccess(
  menuItemId: number,
  user: User,
  groups: Group[],
  groupPerms: GroupPermissions,
  userOverrides: UserOverrides,
  flatMenuItems: MenuItem[]
): PermissionStatus {
  // Find current menu item
  const currentItem = flatMenuItems.find(item => item.id === menuItemId);
  if (!currentItem) return 'denied';

  // 1. Recursive Parent Check
  if (currentItem.parentId !== undefined) {
    const parentStatus = evaluateMenuAccess(
      currentItem.parentId,
      user,
      groups,
      groupPerms,
      userOverrides,
      flatMenuItems
    );
    if (parentStatus !== 'granted') {
      return 'inherited-deny';
    }
  }

  // 2. Resolve own permission
  const userMap = userOverrides[user.id];
  if (userMap && userMap[menuItemId] !== undefined) {
    const override = userMap[menuItemId];
    if (override === 'allow') return 'granted';
    if (override === 'deny') return 'denied';
    // If inherit, continue to group checks
  }

  // 3. Resolve group permissions
  const userGroupIds = user.groupIds;
  if (userGroupIds && userGroupIds.length > 0) {
    const hasGroupAccess = userGroupIds.some(groupId => {
      const allowedIds = groupPerms[groupId];
      return allowedIds && allowedIds.includes(menuItemId);
    });
    if (hasGroupAccess) return 'granted';
  }

  return 'denied';
}
