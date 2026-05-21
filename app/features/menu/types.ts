export interface MenuConfig {
  id: string;
  name: string;
  description: string;
}

export interface MenuItem {
  id: number;
  label: string;
  path?: string;         // Optional if folder/category container
  icon?: string;         // Icon key identifier (e.g. 'dashboard', 'users', 'settings')
  parentId?: number;     // Parent ID if flat adjacency list
  sort_order: number;
  children?: MenuItem[]; // Recursive child items
  menuId?: string;       // Scope of the menu tree
}
