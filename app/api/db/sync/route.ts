import { NextResponse, NextRequest } from 'next/server';
import { getDB } from '../db';
import { logAction } from '../../logs/service';

// 1. GET - Fetch full dynamic snapshot from SQLite
export async function GET() {
  try {
    const db = getDB();

    // Query menus
    const menus = db.prepare('SELECT id, name, description FROM menus').all() as { id: string; name: string; description: string | null }[];

    // Query menu_items
    const menuItemsRows = db.prepare('SELECT id, label, icon, path, parent_id, menu_id, sort_order FROM menu_items').all() as any[];
    const menuItems = menuItemsRows.map(item => ({
      id: item.id,
      label: item.label,
      icon: item.icon || undefined,
      path: item.path || undefined,
      parentId: item.parent_id !== null ? item.parent_id : undefined,
      menuId: item.menu_id,
      sort_order: item.sort_order
    }));

    // Query users with their groups
    const usersRows = db.prepare(`
      SELECT u.id, u.name, u.email, u.avatar_color as avatarColor, u.password,
             GROUP_CONCAT(ug.group_id) as group_ids
      FROM users u
      LEFT JOIN user_groups ug ON u.id = ug.user_id
      GROUP BY u.id
    `).all() as any[];
    
    const users = usersRows.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      avatarColor: u.avatarColor,
      password: u.password,
      groupIds: u.group_ids ? u.group_ids.split(',') : []
    }));

    // Query groups
    const groups = db.prepare('SELECT id, name, description, color FROM groups').all() as { id: string; name: string; description: string | null; color: string }[];

    // Query group_permissions dictionary
    const groupPermsRows = db.prepare('SELECT group_id, menu_item_id FROM group_permissions').all() as { group_id: string; menu_item_id: number }[];
    const groupPermissions: Record<string, number[]> = {};
    for (const row of groupPermsRows) {
      if (!groupPermissions[row.group_id]) {
        groupPermissions[row.group_id] = [];
      }
      groupPermissions[row.group_id].push(row.menu_item_id);
    }

    // Query user_overrides dictionary
    const overridesRows = db.prepare('SELECT user_id, menu_item_id, override_type FROM user_overrides').all() as { user_id: string; menu_item_id: number; override_type: 'allow' | 'deny' }[];
    const userOverrides: Record<string, Record<number, 'allow' | 'deny'>> = {};
    for (const row of overridesRows) {
      if (!userOverrides[row.user_id]) {
        userOverrides[row.user_id] = {};
      }
      userOverrides[row.user_id][row.menu_item_id] = row.override_type;
    }

    return NextResponse.json({
      success: true,
      menus,
      flatItems: menuItems,
      users,
      groups,
      groupPermissions,
      userOverrides
    });
  } catch (err: any) {
    console.error('Error fetching SQLite data:', err);
    return NextResponse.json({
      success: false,
      error: 'Database Error',
      message: err.message || 'Failed to query local SQLite database.'
    }, { status: 500 });
  }
}

// 2. POST - Commit atomic mutations to SQLite
export async function POST(request: NextRequest) {
  try {
    const { type, data } = await request.json();
    const db = getDB();

    db.exec('BEGIN TRANSACTION;');

    try {
      let auditCategory: 'AUTH' | 'DATABASE' | 'SYSTEM' | 'MENU' = 'DATABASE';
      let auditMessage = '';

      if (type === 'SET_MENU_ITEMS') {
        db.exec('DELETE FROM menu_items;');
        const insert = db.prepare(`
          INSERT INTO menu_items (id, label, icon, path, parent_id, menu_id, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        for (const item of data) {
          insert.run(
            item.id,
            item.label,
            item.icon || null,
            item.path || null,
            item.parentId !== undefined && item.parentId !== null ? item.parentId : null,
            item.menuId || 'menu-main',
            item.sort_order || 0
          );
        }
        auditCategory = 'MENU';
        auditMessage = `Synchronized menu items registry (${data.length} items total).`;
      } else if (type === 'SET_MENUS') {
        db.exec('DELETE FROM menus;');
        const insert = db.prepare('INSERT INTO menus (id, name, description) VALUES (?, ?, ?)');
        for (const menu of data) {
          insert.run(menu.id, menu.name, menu.description || null);
        }
        auditCategory = 'MENU';
        auditMessage = `Synchronized structural navigation menus (${data.length} menus total).`;
      } else if (type === 'SET_GROUP_PERMISSIONS') {
        db.exec('DELETE FROM group_permissions;');
        const insert = db.prepare('INSERT INTO group_permissions (group_id, menu_item_id) VALUES (?, ?)');
        let permCount = 0;
        for (const [groupId, menuItemIds] of Object.entries(data as Record<string, number[]>)) {
          for (const menuItemId of menuItemIds) {
            insert.run(groupId, menuItemId);
            permCount++;
          }
        }
        auditCategory = 'AUTH';
        auditMessage = `Updated group permissions role matrix mapping (${permCount} grants).`;
      } else if (type === 'SET_USER_OVERRIDES') {
        db.exec('DELETE FROM user_overrides;');
        const insert = db.prepare('INSERT INTO user_overrides (user_id, menu_item_id, override_type) VALUES (?, ?, ?)');
        let overrideCount = 0;
        for (const [userId, overrides] of Object.entries(data as Record<string, Record<string, 'allow' | 'deny'>>)) {
          for (const [menuItemIdStr, overrideVal] of Object.entries(overrides)) {
            const menuItemId = parseInt(menuItemIdStr, 10);
            insert.run(userId, menuItemId, overrideVal);
            overrideCount++;
          }
        }
        auditCategory = 'AUTH';
        auditMessage = `Updated granular user access overrides registry (${overrideCount} active overrides).`;
      } else if (type === 'SET_USERS') {
        db.exec('DELETE FROM user_groups;');
        db.exec('DELETE FROM users;');
        const insertUser = db.prepare('INSERT INTO users (id, name, email, avatar_color, password) VALUES (?, ?, ?, ?, ?)');
        const insertUserGroup = db.prepare('INSERT INTO user_groups (user_id, group_id) VALUES (?, ?)');
        for (const u of data) {
          insertUser.run(u.id, u.name, u.email, u.avatarColor || 'indigo', u.password || 'password');
          for (const groupId of u.groupIds) {
            insertUserGroup.run(u.id, groupId);
          }
        }
        auditCategory = 'AUTH';
        auditMessage = `Modified simulated users database registry (${data.length} registered profiles).`;
      } else if (type === 'SET_GROUPS') {
        db.exec('DELETE FROM groups;');
        const insertGroup = db.prepare('INSERT INTO groups (id, name, description, color) VALUES (?, ?, ?, ?)');
        for (const group of data) {
          insertGroup.run(group.id, group.name, group.description || null, group.color || 'emerald');
        }
        auditCategory = 'AUTH';
        auditMessage = `Updated local access control groups list (${data.length} groups total).`;
      } else {
        throw new Error(`Unsupported mutation type: ${type}`);
      }

      // Write action log atomically inside transaction
      const userId = request.headers.get('x-user-id') || 'system';
      let userEmail = 'system@system.local';
      if (userId !== 'system') {
        const userRow = db.prepare('SELECT email FROM users WHERE id = ?').get(userId) as any;
        if (userRow) {
          userEmail = userRow.email;
        } else {
          userEmail = `${userId}@system.local`;
        }
      }

      const now = new Date();
      db.prepare(`
        INSERT INTO audit_logs (id, timestamp, level, category, message, user, ip)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        `log-act-${now.getTime()}-${Math.floor(Math.random() * 1000)}`,
        now.toISOString(),
        'INFO',
        auditCategory,
        auditMessage,
        userEmail,
        '127.0.0.1'
      );

      db.exec('COMMIT;');
      return NextResponse.json({ success: true });
    } catch (e: any) {
      db.exec('ROLLBACK;');
      throw e;
    }
  } catch (err: any) {
    console.error('Error executing SQLite mutation:', err);
    return NextResponse.json({
      success: false,
      error: 'Mutation Error',
      message: err.message || 'Failed to synchronize SQLite state transaction.'
    }, { status: 500 });
  }
}
