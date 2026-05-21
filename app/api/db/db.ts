import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { defaultMenus, defaultDbMenuItems } from '@/app/features/menu/data';
import {
  defaultUsers,
  defaultGroups,
  defaultGroupPermissions,
  defaultUserOverrides,
} from '@/app/features/permissions/data';

// Database path in workspace root
const DB_PATH = path.join(process.cwd(), 'menu_os.db');

let databaseInstance: DatabaseSync | null = null;

export function getDB(): DatabaseSync {
  if (databaseInstance) return databaseInstance;

  const db = new DatabaseSync(DB_PATH);
  databaseInstance = db;

  // Enable foreign keys and configure WAL mode for performance
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  // Initialize schema
  db.exec(`
    CREATE TABLE IF NOT EXISTS menus (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY,
      label TEXT NOT NULL,
      icon TEXT,
      path TEXT,
      parent_id INTEGER,
      menu_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (parent_id) REFERENCES menu_items(id) ON DELETE CASCADE,
      FOREIGN KEY (menu_id) REFERENCES menus(id) ON DELETE CASCADE
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      avatar_color TEXT NOT NULL DEFAULT 'indigo',
      password TEXT NOT NULL DEFAULT 'password'
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      color TEXT NOT NULL DEFAULT 'emerald'
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS user_groups (
      user_id TEXT,
      group_id TEXT,
      PRIMARY KEY (user_id, group_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS group_permissions (
      group_id TEXT,
      menu_item_id INTEGER,
      PRIMARY KEY (group_id, menu_item_id),
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS user_overrides (
      user_id TEXT,
      menu_item_id INTEGER,
      override_type TEXT CHECK (override_type IN ('allow', 'deny')),
      PRIMARY KEY (user_id, menu_item_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      level TEXT NOT NULL CHECK (level IN ('INFO', 'WARN', 'ERROR', 'DEBUG')),
      category TEXT NOT NULL CHECK (category IN ('AUTH', 'DATABASE', 'SYSTEM', 'MENU')),
      message TEXT NOT NULL,
      user TEXT NOT NULL,
      ip TEXT NOT NULL
    );
  `);

  // Seeding
  seedDatabase(db);

  // Migration for new admin menu items
  ensureAdminItemsExist(db);

  return db;
}

function seedDatabase(db: DatabaseSync) {
  // Check if already seeded
  const checkCount = db.prepare('SELECT COUNT(*) as count FROM menus').get() as { count: number };
  if (checkCount.count > 0) return; // DB already has data

  console.log('--- SEEDING SQLITE DATABASE ---');

  // Seed menus
  const insertMenu = db.prepare('INSERT INTO menus (id, name, description) VALUES (?, ?, ?)');
  for (const menu of defaultMenus) {
    insertMenu.run(menu.id, menu.name, menu.description || null);
  }

  // Seed menu_items
  const insertMenuItem = db.prepare('INSERT INTO menu_items (id, label, icon, path, parent_id, menu_id, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)');
  for (const item of defaultDbMenuItems) {
    insertMenuItem.run(
      item.id,
      item.label,
      item.icon || null,
      item.path || null,
      item.parentId !== undefined ? item.parentId : null,
      item.menuId || 'menu-main',
      item.sort_order
    );
  }

  // Seed groups
  const insertGroup = db.prepare('INSERT INTO groups (id, name, description, color) VALUES (?, ?, ?, ?)');
  for (const group of defaultGroups) {
    insertGroup.run(group.id, group.name, group.description || null, group.color || 'emerald');
  }

  // Seed users and user_groups mapping
  const insertUser = db.prepare('INSERT INTO users (id, name, email, avatar_color, password) VALUES (?, ?, ?, ?, ?)');
  const insertUserGroup = db.prepare('INSERT INTO user_groups (user_id, group_id) VALUES (?, ?)');
  for (const user of defaultUsers) {
    insertUser.run(user.id, user.name, user.email, user.avatarColor || 'indigo', user.password || 'password');
    for (const groupId of user.groupIds) {
      insertUserGroup.run(user.id, groupId);
    }
  }

  // Seed group_permissions
  const insertGroupPerm = db.prepare('INSERT INTO group_permissions (group_id, menu_item_id) VALUES (?, ?)');
  for (const [groupId, menuItemIds] of Object.entries(defaultGroupPermissions)) {
    for (const menuItemId of menuItemIds) {
      insertGroupPerm.run(groupId, menuItemId);
    }
  }

  // Seed user_overrides
  const insertOverride = db.prepare('INSERT INTO user_overrides (user_id, menu_item_id, override_type) VALUES (?, ?, ?)');
  for (const [userId, overrides] of Object.entries(defaultUserOverrides)) {
    for (const [menuItemIdStr, overrideVal] of Object.entries(overrides)) {
      const menuItemId = parseInt(menuItemIdStr, 10);
      insertOverride.run(userId, menuItemId, overrideVal);
    }
  }

  // Seed initial audit logs
  const insertLog = db.prepare('INSERT INTO audit_logs (id, timestamp, level, category, message, user, ip) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const initialLogs = [
    { id: 'log-1', timestamp: '2026-05-21T21:40:05Z', level: 'INFO', category: 'AUTH', message: "User 'toppy' initialized MenuOS session.", user: 'toppy@system.local', ip: '10.0.4.12' },
    { id: 'log-2', timestamp: '2026-05-21T21:41:12Z', level: 'WARN', category: 'DATABASE', message: "Slow SQL execution caught on query ID: 4128 (duration: 342ms).", user: 'system', ip: '10.0.4.12' },
    { id: 'log-3', timestamp: '2026-05-21T21:42:19Z', level: 'INFO', category: 'MENU', message: "Hierarchy tree successfully updated: added 'Database Cluster' node.", user: 'jane.d@system.local', ip: '10.0.4.13' },
    { id: 'log-4', timestamp: '2026-05-21T21:43:33Z', level: 'ERROR', category: 'SYSTEM', message: "Failed database ping on secondary instance - auto failover triggered.", user: 'system', ip: '10.0.4.12' },
    { id: 'log-5', timestamp: '2026-05-21T21:44:02Z', level: 'INFO', category: 'MENU', message: "Relational Adjacency List model loaded successfully from schema.sql.", user: 'system', ip: '127.0.0.1' },
    { id: 'log-6', timestamp: '2026-05-21T21:45:15Z', level: 'INFO', category: 'AUTH', message: "User session authenticated via secure OAuth token.", user: 'jane.d@system.local', ip: '10.0.4.13' },
    { id: 'log-7', timestamp: '2026-05-21T21:47:01Z', level: 'WARN', category: 'SYSTEM', message: "Memory utilization exceeds 85% on Cluster Infra Node 01.", user: 'system', ip: '10.0.4.12' },
    { id: 'log-8', timestamp: '2026-05-21T21:49:45Z', level: 'INFO', category: 'MENU', message: "Menu item ID 4 (User Audit Logs) loaded directly into DOM.", user: 'toppy@system.local', ip: '10.0.4.12' },
    { id: 'log-9', timestamp: '2026-05-21T21:50:10Z', level: 'DEBUG', category: 'DATABASE', message: "Connection pool expanded: active=45 standby=5 max=100.", user: 'system', ip: '127.0.0.1' },
    { id: 'log-10', timestamp: '2026-05-21T21:52:32Z', level: 'ERROR', category: 'AUTH', message: "Brute force attempt detected: 5 consecutive SSH failures from unrecognized client.", user: 'attacker@unknown.domain', ip: '198.51.100.42' }
  ];
  for (const log of initialLogs) {
    insertLog.run(log.id, log.timestamp, log.level, log.category, log.message, log.user, log.ip);
  }

  console.log('--- SEEDING COMPLETE ---');
}

function ensureAdminItemsExist(db: DatabaseSync) {
  try {
    const item10 = db.prepare('SELECT COUNT(*) as count FROM menu_items WHERE id = 10').get() as { count: number };
    if (item10.count === 0) {
      console.log('--- MIGRATING DATABASE: ADDING ITEM 10 (Route Simulator) ---');
      db.prepare(`
        INSERT INTO menu_items (id, label, icon, path, parent_id, menu_id, sort_order)
        VALUES (10, 'Route Simulator', 'Compass', '/admin/dashboard', NULL, 'menu-main', 4)
      `).run();
    } else {
      db.prepare(`
        UPDATE menu_items
        SET label = 'Route Simulator', icon = 'Compass', path = '/admin/dashboard', parent_id = NULL, menu_id = 'menu-main', sort_order = 4
        WHERE id = 10
      `).run();
    }

    const item11 = db.prepare('SELECT COUNT(*) as count FROM menu_items WHERE id = 11').get() as { count: number };
    if (item11.count === 0) {
      console.log('--- MIGRATING DATABASE: ADDING ITEM 11 (Background Tasks) ---');
      db.prepare(`
        INSERT INTO menu_items (id, label, icon, path, parent_id, menu_id, sort_order)
        VALUES (11, 'Background Tasks', 'Activity', '/admin/tasks', NULL, 'menu-main', 5)
      `).run();
    } else {
      db.prepare(`
        UPDATE menu_items
        SET label = 'Background Tasks', icon = 'Activity', path = '/admin/tasks', parent_id = NULL, menu_id = 'menu-main', sort_order = 5
        WHERE id = 11
      `).run();
    }

    const item12 = db.prepare('SELECT COUNT(*) as count FROM menu_items WHERE id = 12').get() as { count: number };
    if (item12.count === 0) {
      console.log('--- MIGRATING DATABASE: ADDING ITEM 12 (Hierarchy Manager) ---');
      db.prepare(`
        INSERT INTO menu_items (id, label, icon, path, parent_id, menu_id, sort_order)
        VALUES (12, 'Hierarchy Manager', 'Network', '/admin/hierarchy', NULL, 'menu-main', 6)
      `).run();
    } else {
      db.prepare(`
        UPDATE menu_items
        SET label = 'Hierarchy Manager', icon = 'Network', path = '/admin/hierarchy', parent_id = NULL, menu_id = 'menu-main', sort_order = 6
        WHERE id = 12
      `).run();
    }

    const item13 = db.prepare('SELECT COUNT(*) as count FROM menu_items WHERE id = 13').get() as { count: number };
    if (item13.count === 0) {
      console.log('--- MIGRATING DATABASE: ADDING ITEM 13 (Permissions Console) ---');
      db.prepare(`
        INSERT INTO menu_items (id, label, icon, path, parent_id, menu_id, sort_order)
        VALUES (13, 'Permissions Console', 'Lock', '/admin/permissions', NULL, 'menu-main', 7)
      `).run();
    } else {
      db.prepare(`
        UPDATE menu_items
        SET label = 'Permissions Console', icon = 'Lock', path = '/admin/permissions', parent_id = NULL, menu_id = 'menu-main', sort_order = 7
        WHERE id = 13
      `).run();
    }

    // Ensure default permissions map for Super Admin and Developer groups
    db.prepare("INSERT OR IGNORE INTO group_permissions (group_id, menu_item_id) VALUES ('grp-admin', 10)").run();
    db.prepare("INSERT OR IGNORE INTO group_permissions (group_id, menu_item_id) VALUES ('grp-admin', 11)").run();
    db.prepare("INSERT OR IGNORE INTO group_permissions (group_id, menu_item_id) VALUES ('grp-admin', 12)").run();
    db.prepare("INSERT OR IGNORE INTO group_permissions (group_id, menu_item_id) VALUES ('grp-admin', 13)").run();

    db.prepare("INSERT OR IGNORE INTO group_permissions (group_id, menu_item_id) VALUES ('grp-dev', 10)").run();
    db.prepare("INSERT OR IGNORE INTO group_permissions (group_id, menu_item_id) VALUES ('grp-dev', 11)").run();
    db.prepare("INSERT OR IGNORE INTO group_permissions (group_id, menu_item_id) VALUES ('grp-dev', 12)").run();
    db.prepare("INSERT OR IGNORE INTO group_permissions (group_id, menu_item_id) VALUES ('grp-dev', 13)").run();

  } catch (err) {
    console.error('Migration failed:', err);
  }
}
