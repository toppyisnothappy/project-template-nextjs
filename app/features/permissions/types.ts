export interface User {
  id: string;
  name: string;
  email: string;
  groupIds: string[]; // Many groups can belong to a user
  avatarColor: string; // Tailwind v4 dynamic colors
  password?: string; // Optional password for login credentials
}

export interface Group {
  id: string;
  name: string;
  description: string;
  color: string; // HSL color classes
}

// Maps groupId -> list of menuItemId numbers that have access
export type GroupPermissions = Record<string, number[]>;

// Maps userId -> Maps menuItemId -> Override directive
export type UserOverrides = Record<string, Record<number, 'allow' | 'deny' | 'inherit'>>;

export type PermissionStatus = 'granted' | 'denied' | 'inherited-deny';
