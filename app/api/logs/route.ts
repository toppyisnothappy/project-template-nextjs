import { NextResponse, NextRequest } from 'next/server';
import { getLogs } from './service';
import { getDB } from '../db/db';
import { evaluateMenuAccess } from '@/app/features/permissions/data';

export async function GET(request: NextRequest) {
  // Extract user ID from headers
  let userId = request.headers.get('x-user-id') || request.headers.get('x-simulated-user-id');

  // Fallback to check Authorization header
  const authHeader = request.headers.get('Authorization');
  if (!userId && authHeader && authHeader.startsWith('Bearer ')) {
    userId = authHeader.substring(7);
  }

  if (!userId) {
    return NextResponse.json({
      success: false,
      error: 'Unauthorized',
      message: 'Security Alert: Missing simulated session identifier (x-user-id or Authorization header).',
      details: 'Your query was rejected by the server firewall. Please specify a valid simulated user context.'
    }, { status: 401 });
  }

  const db = getDB();

  // Find simulated user from SQLite
  const userRow = db.prepare('SELECT id, name, email, avatar_color, password FROM users WHERE id = ?').get(userId) as any;
  if (!userRow) {
    return NextResponse.json({
      success: false,
      error: 'Unauthorized',
      message: `Security Alert: Invalid user context '${userId}' parsed by route firewall.`,
      details: 'The specified simulated user does not exist in the dynamic database registry.'
    }, { status: 401 });
  }

  // Find groups of user from SQLite
  const userGroupsRows = db.prepare('SELECT group_id FROM user_groups WHERE user_id = ?').all(userId) as { group_id: string }[];
  const userGroupIds = userGroupsRows.map(g => g.group_id);

  const user = {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    groupIds: userGroupIds,
    avatarColor: userRow.avatar_color,
    password: userRow.password
  };

  // Find groups from SQLite
  const groups = db.prepare('SELECT id, name, description, color FROM groups').all() as any[];

  // Find group permissions from SQLite
  const groupPermsRows = db.prepare('SELECT group_id, menu_item_id FROM group_permissions').all() as { group_id: string; menu_item_id: number }[];
  const groupPermissions: Record<string, number[]> = {};
  for (const row of groupPermsRows) {
    if (!groupPermissions[row.group_id]) {
      groupPermissions[row.group_id] = [];
    }
    groupPermissions[row.group_id].push(row.menu_item_id);
  }

  // Find user overrides from SQLite
  const overridesRows = db.prepare('SELECT user_id, menu_item_id, override_type FROM user_overrides').all() as { user_id: string; menu_item_id: number; override_type: 'allow' | 'deny' }[];
  const userOverrides: Record<string, Record<number, 'allow' | 'deny'>> = {};
  for (const row of overridesRows) {
    if (!userOverrides[row.user_id]) {
      userOverrides[row.user_id] = {};
    }
    userOverrides[row.user_id][row.menu_item_id] = row.override_type;
  }

  // Find menu items from SQLite
  const menuItemsRows = db.prepare('SELECT id, label, icon, path, parent_id, menu_id, sort_order FROM menu_items').all() as any[];
  const flatDbMenuItems = menuItemsRows.map(item => ({
    id: item.id,
    label: item.label,
    icon: item.icon || undefined,
    path: item.path || undefined,
    parentId: item.parent_id !== null ? item.parent_id : undefined,
    menuId: item.menu_id,
    sort_order: item.sort_order
  }));

  // Evaluate access to menu item 4 (User Audit Logs)
  const permissionStatus = evaluateMenuAccess(
    4, // Node 4 is "User Audit Logs"
    user,
    groups,
    groupPermissions,
    userOverrides,
    flatDbMenuItems
  );

  if (permissionStatus !== 'granted') {
    return NextResponse.json({
      success: false,
      error: 'Forbidden',
      message: 'Access Denied: Insufficient authorization permissions.',
      details: `User '${user.name}' (${user.email}) does not hold read permissions on Menu Node ID 4 (User Audit Logs). Access evaluation code: ${permissionStatus.toUpperCase()}`
    }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const level = searchParams.get('level');
  const category = searchParams.get('category');
  const search = searchParams.get('search');

  const { logs, timestamp } = getLogs(level, category, search);

  return NextResponse.json({
    logs,
    total: logs.length,
    timestamp
  });
}


