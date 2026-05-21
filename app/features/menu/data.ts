import { MenuItem, MenuConfig } from './types';

export const defaultMenus: MenuConfig[] = [
  {
    id: 'menu-main',
    name: 'Main Navigation Menu',
    description: 'Primary sidebar layout containing dashboard, users, and core system consoles.',
  },
  {
    id: 'menu-admin',
    name: 'Administrative Utilities',
    description: 'Custom back-office controls, background jobs, and developer consoles.',
  },
];

// Flat database rows representing the adjacency list table model
export const defaultDbMenuItems: MenuItem[] = [
  { id: 1, label: 'Dashboard Overview', path: '/dashboard', icon: 'LayoutDashboard', parentId: undefined, sort_order: 1, menuId: 'menu-main' },
  { id: 2, label: 'User Management', path: undefined, icon: 'Users', parentId: undefined, sort_order: 2, menuId: 'menu-main' },
  { id: 3, label: 'User Directory', path: '/users/directory', icon: 'UserSquare', parentId: 2, sort_order: 1, menuId: 'menu-main' },
  { id: 4, label: 'User Audit Logs', path: '/users/logs', icon: 'Activity', parentId: 2, sort_order: 2, menuId: 'menu-main' },
  { id: 5, label: 'System Admin Console', path: undefined, icon: 'ShieldAlert', parentId: undefined, sort_order: 3, menuId: 'menu-main' },
  { id: 6, label: 'Global Settings', path: '/system/settings', icon: 'Settings', parentId: 5, sort_order: 1, menuId: 'menu-main' },
  { id: 7, label: 'Infrastructure', path: undefined, icon: 'Server', parentId: 5, sort_order: 2, menuId: 'menu-main' },
  { id: 8, label: 'Database Cluster', path: '/system/infra/database', icon: 'Database', parentId: 7, sort_order: 1, menuId: 'menu-main' },
  { id: 9, label: 'Server Instances', path: '/system/infra/servers', icon: 'Cpu', parentId: 7, sort_order: 2, menuId: 'menu-main' },
  
  // Administrative Utilities (Moved to menu-main)
  { id: 10, label: 'Route Simulator', path: '/admin/dashboard', icon: 'Compass', parentId: undefined, sort_order: 4, menuId: 'menu-main' },
  { id: 11, label: 'Background Tasks', path: '/admin/tasks', icon: 'Activity', parentId: undefined, sort_order: 5, menuId: 'menu-main' },
  { id: 12, label: 'Hierarchy Manager', path: '/admin/hierarchy', icon: 'Network', parentId: undefined, sort_order: 6, menuId: 'menu-main' },
  { id: 13, label: 'Permissions Console', path: '/admin/permissions', icon: 'Lock', parentId: undefined, sort_order: 7, menuId: 'menu-main' },
];


// Helper to convert flat adjacency list into recursive tree structure
export function buildMenuTree(items: MenuItem[]): MenuItem[] {
  const itemMap = new Map<number, MenuItem & { children: MenuItem[] }>();
  
  // Create mapping
  items.forEach(item => {
    itemMap.set(item.id, { ...item, children: [] });
  });
  
  const rootItems: MenuItem[] = [];
  
  // Build relationship hierarchy
  items.forEach(item => {
    const mappedItem = itemMap.get(item.id)!;
    if (item.parentId !== undefined && itemMap.has(item.parentId)) {
      const parent = itemMap.get(item.parentId)!;
      parent.children.push(mappedItem);
    } else {
      rootItems.push(mappedItem);
    }
  });
  
  // Recursive sorting function
  const sortRecursive = (node: MenuItem & { children: MenuItem[] }) => {
    node.children.sort((a, b) => a.sort_order - b.sort_order);
    node.children.forEach(child => sortRecursive(child as MenuItem & { children: MenuItem[] }));
  };

  rootItems.forEach(item => sortRecursive(itemMap.get(item.id)!));
  return rootItems.sort((a, b) => a.sort_order - b.sort_order);
}
