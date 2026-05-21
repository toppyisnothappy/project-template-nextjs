'use client';

import { useState } from 'react';
import { MenuItem, MenuConfig } from '../types';
import Icon from './Icon';

interface TreeManagerProps {
  flatItems: MenuItem[];
  onAdd: (item: MenuItem) => void;
  onUpdate: (id: number, updated: MenuItem) => void;
  onDelete: (id: number) => void;

  // Multi-menu additions
  menus: MenuConfig[];
  selectedMenuIdForEdit: string;
  onSelectMenuForEdit: (menuId: string) => void;
  onCreateMenu: (menu: MenuConfig) => void;
  onUpdateMenu: (id: string, updated: MenuConfig) => void;
  onDeleteMenu: (id: string) => void;
}

const AVAILABLE_ICONS = [
  'LayoutDashboard', 'Users', 'UserSquare', 'Activity', 'ShieldAlert',
  'Settings', 'Server', 'Database', 'Cpu', 'Compass', 'Layout',
  'FileText', 'BarChart', 'Menu', 'Hash', 'Globe', 'Lock'
];

export default function TreeManager({
  flatItems,
  onAdd,
  onUpdate,
  onDelete,
  menus,
  selectedMenuIdForEdit,
  onSelectMenuForEdit,
  onCreateMenu,
  onUpdateMenu,
  onDeleteMenu,
}: TreeManagerProps) {
  // 1. Menu Configurations Pane State
  const [isEditingMenuDetails, setIsEditingMenuDetails] = useState(false);
  const [editMenuId, setEditMenuId] = useState<string | null>(null);
  const [menuFormData, setMenuFormData] = useState({
    id: '',
    name: '',
    description: '',
  });
  const [menuFormError, setMenuFormError] = useState('');

  // Edit Menu Inline Form States
  const [editMenuName, setEditMenuName] = useState('');
  const [editMenuDescription, setEditMenuDescription] = useState('');

  // 2. Menu Nodes Form State
  const [isEditingNode, setIsEditingNode] = useState(false);
  const [editNodeId, setEditNodeId] = useState<number | null>(null);
  const [nodeFormData, setNodeFormData] = useState({
    id: '',
    label: '',
    path: '',
    icon: 'LayoutDashboard',
    parentId: '',
    sort_order: 1
  });
  const [nodeFormError, setNodeFormError] = useState('');

  // Derive items belonging only to the selected menu
  const selectedMenuItems = flatItems.filter(item => (item.menuId || 'menu-main') === selectedMenuIdForEdit);

  // --- Handlers: Menu Configurations ---

  const handleStartEditMenu = (menu: MenuConfig) => {
    setEditMenuId(menu.id);
    setEditMenuName(menu.name);
    setEditMenuDescription(menu.description);
    setIsEditingMenuDetails(true);
  };

  const handleSaveMenuDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMenuId || !editMenuName.trim() || !editMenuDescription.trim()) return;

    onUpdateMenu(editMenuId, {
      id: editMenuId,
      name: editMenuName.trim(),
      description: editMenuDescription.trim(),
    });
    setIsEditingMenuDetails(false);
    setEditMenuId(null);
  };

  const handleAddMenuSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMenuFormError('');

    const cleanId = menuFormData.id.toLowerCase().trim().replace(/[^a-z0-9-_]/g, '');
    const prefixId = cleanId.startsWith('menu-') ? cleanId : `menu-${cleanId}`;

    if (!cleanId || !menuFormData.name.trim() || !menuFormData.description.trim()) {
      setMenuFormError('All menu details are required.');
      return;
    }

    if (menus.some(m => m.id === prefixId)) {
      setMenuFormError(`Menu with ID Key "${prefixId}" already exists.`);
      return;
    }

    const newMenu: MenuConfig = {
      id: prefixId,
      name: menuFormData.name.trim(),
      description: menuFormData.description.trim(),
    };

    onCreateMenu(newMenu);
    
    // Reset Form
    setMenuFormData({
      id: '',
      name: '',
      description: '',
    });
    
    // Select newly created menu automatically
    onSelectMenuForEdit(prefixId);
  };

  // --- Handlers: Menu Node Items ---

  const resetNodeForm = () => {
    setIsEditingNode(false);
    setEditNodeId(null);
    setNodeFormData({
      id: '',
      label: '',
      path: '',
      icon: 'LayoutDashboard',
      parentId: '',
      sort_order: 1
    });
    setNodeFormError('');
  };

  const startEditNode = (item: MenuItem) => {
    setIsEditingNode(true);
    setEditNodeId(item.id);
    setNodeFormData({
      id: String(item.id),
      label: item.label,
      path: item.path || '',
      icon: item.icon || 'LayoutDashboard',
      parentId: item.parentId !== undefined ? String(item.parentId) : '',
      sort_order: item.sort_order
    });
    setNodeFormError('');
  };

  // Detect cycle dependencies (is node a descendant of targetParent?)
  const causesCycle = (nodeId: number, targetParentId: number): boolean => {
    if (!targetParentId) return false;
    if (nodeId === targetParentId) return true;
    
    let currentParent = selectedMenuItems.find(item => item.id === targetParentId);
    while (currentParent) {
      if (currentParent.parentId === nodeId) {
        return true; // Parent references child -> CYCLE!
      }
      currentParent = currentParent.parentId !== undefined
        ? selectedMenuItems.find(item => item.id === currentParent!.parentId)
        : undefined;
    }
    return false;
  };

  const handleNodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNodeFormError('');

    const numericId = Number(nodeFormData.id.trim());
    const numericParentId = nodeFormData.parentId ? Number(nodeFormData.parentId) : undefined;

    if (isNaN(numericId) || !nodeFormData.id.trim() || !nodeFormData.label.trim()) {
      setNodeFormError('Valid Numeric ID and Label are required.');
      return;
    }

    // ID validation for creations
    if (!isEditingNode && flatItems.some(item => item.id === numericId)) {
      setNodeFormError(`Node item with ID "${numericId}" already exists globally.`);
      return;
    }

    // Cycle check
    if (numericParentId !== undefined && causesCycle(numericId, numericParentId)) {
      setNodeFormError('Circular hierarchy detected! A node cannot have its own descendant as a parent.');
      return;
    }

    const itemToSubmit: MenuItem = {
      id: numericId,
      label: nodeFormData.label.trim(),
      path: nodeFormData.path.trim() || undefined,
      icon: nodeFormData.icon,
      parentId: numericParentId,
      sort_order: Number(nodeFormData.sort_order),
      menuId: selectedMenuIdForEdit,
    };

    if (isEditingNode && editNodeId !== null) {
      onUpdate(editNodeId, itemToSubmit);
    } else {
      onAdd(itemToSubmit);
    }

    resetNodeForm();
  };

  const activeEditingMenu = menus.find(m => m.id === selectedMenuIdForEdit) || menus[0];

  // Render a flat list representing the nested visual tree recursively
  const renderTreeList = (parentId: number | undefined, depth: number = 0) => {
    const levelItems = selectedMenuItems
      .filter(item => item.parentId === parentId)
      .sort((a, b) => a.sort_order - b.sort_order);

    return levelItems.map(item => {
      const hasChildren = selectedMenuItems.some(child => child.parentId === item.id);
      
      return (
        <div key={item.id} className="flex flex-col w-full">
          <div 
            style={{ marginLeft: `${depth * 1.5}rem` }}
            className={`
              flex items-center justify-between p-3 my-0.5 rounded-xl border transition
              ${isEditingNode && editNodeId === item.id 
                ? 'border-emerald-500/40 bg-emerald-500/5 shadow-emerald-500/5' 
                : 'border-zinc-800 bg-zinc-900/10 hover:bg-zinc-900/30'
              }
            `}
          >
            <div className="flex items-center gap-2.5">
              {depth > 0 && (
                <span className="text-zinc-700 font-mono">└──</span>
              )}
              
              <div className="w-7 h-7 rounded-lg bg-zinc-950 flex items-center justify-center border border-zinc-850">
                <Icon name={item.icon || 'HelpCircle'} className="text-zinc-400 animate-pulse" size={14} />
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-zinc-200">{item.label}</span>
                  <span className="text-[9px] px-1 py-0.25 rounded bg-zinc-800 text-zinc-500 font-mono">
                    #{item.id}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-[10px] text-zinc-550 font-mono">
                  <span>/{item.path || 'container'}</span>
                  <span>•</span>
                  <span>Order: {item.sort_order}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => startEditNode(item)}
                className="w-7 h-7 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-200 flex items-center justify-center transition"
                title="Modify Node"
              >
                <Icon name="Edit" size={12} />
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="w-7 h-7 rounded-lg hover:bg-rose-500/10 text-zinc-650 hover:text-rose-450 flex items-center justify-center transition"
                title="Purge Node"
              >
                <Icon name="Trash" size={12} />
              </button>
            </div>
          </div>
          
          {hasChildren && renderTreeList(item.id, depth + 1)}
        </div>
      );
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 p-6 animate-slide-in">
      
      {/* 1. Left Pane: Menu Trees Directory */}
      <div className="xl:col-span-4 flex flex-col gap-4 bg-zinc-950/40 p-4 rounded-2xl border border-zinc-800/80">
        <div>
          <h3 className="text-xs font-bold text-zinc-450 uppercase tracking-widest flex items-center gap-1.5">
            <Icon name="Menu" size={13} className="text-emerald-400" />
            Menu Directory ({menus.length})
          </h3>
          <p className="text-[10px] text-zinc-650 mt-0.5">Toggle workspaces and manage root configurations</p>
        </div>

        {/* Directory List */}
        <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
          {menus.map(menu => {
            const isActive = menu.id === selectedMenuIdForEdit;
            const itemsCount = flatItems.filter(item => (item.menuId || 'menu-main') === menu.id).length;

            return (
              <div
                key={menu.id}
                onClick={() => {
                  if (menu.id !== selectedMenuIdForEdit) {
                    onSelectMenuForEdit(menu.id);
                    setIsEditingMenuDetails(false);
                    resetNodeForm();
                  }
                }}
                className={`
                  p-3 rounded-xl border text-left cursor-pointer transition select-none flex flex-col gap-1.5
                  ${isActive
                    ? 'border-emerald-500/40 bg-emerald-500/5 text-zinc-100'
                    : 'border-zinc-850 bg-zinc-900/10 text-zinc-450 hover:border-zinc-800 hover:text-zinc-200'
                  }
                `}
              >
                <div className="flex items-center justify-between">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-bold">{menu.name}</span>
                    <span className="text-[9px] text-zinc-600 font-mono">{menu.id}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-450 font-mono font-bold">
                      {itemsCount} Nodes
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartEditMenu(menu);
                      }}
                      className="p-1 rounded bg-zinc-950/60 border border-zinc-800 text-zinc-500 hover:text-emerald-400 hover:border-emerald-500/30 transition"
                      title="Edit menu config"
                    >
                      <Icon name="Edit" size={11} />
                    </button>
                  </div>
                </div>
                <p className="text-[10px] text-zinc-500 leading-normal italic">{menu.description}</p>
              </div>
            );
          })}
        </div>

        {/* Edit Menu details inline / Delete Menu tree */}
        {isEditingMenuDetails && editMenuId && (
          <form onSubmit={handleSaveMenuDetails} className="p-3.5 bg-zinc-900/25 border border-zinc-850 rounded-xl flex flex-col gap-3">
            <div className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1">
              <Icon name="Settings" size={10} /> Edit Menu configuration
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[8px] font-bold text-zinc-550 uppercase">Menu Name</span>
              <input
                type="text"
                required
                value={editMenuName}
                onChange={e => setEditMenuName(e.target.value)}
                className="px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/40"
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[8px] font-bold text-zinc-550 uppercase">Description</span>
              <textarea
                required
                rows={2}
                value={editMenuDescription}
                onChange={e => setEditMenuDescription(e.target.value)}
                className="px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/40 resize-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 mt-1">
              <button
                type="button"
                disabled={editMenuId === 'menu-main'}
                onClick={() => {
                  if (confirm(`Cascade delete entire menu tree "${editMenuName}"? This will delete all its child menu item nodes forever!`)) {
                    onDeleteMenu(editMenuId);
                  }
                }}
                className={`
                  px-2 py-1 rounded text-[9.5px] font-bold flex items-center gap-1 border transition
                  ${editMenuId === 'menu-main'
                    ? 'border-transparent text-zinc-650 cursor-not-allowed opacity-50'
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-450 hover:bg-rose-500/20'
                  }
                `}
                title={editMenuId === 'menu-main' ? 'Cannot delete default main menu' : 'Delete Menu and all nodes'}
              >
                <Icon name="Trash" size={10} /> Purge Menu
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsEditingMenuDetails(false)}
                  className="px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-450 text-[9.5px] font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded bg-emerald-500 text-zinc-950 text-[9.5px] font-bold flex items-center gap-1 transition"
                >
                  <Icon name="Check" size={10} /> Save
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Register New Menu Tree Form */}
        <div className="mt-2 pt-4 border-t border-zinc-850/60 flex flex-col gap-2.5">
          <h4 className="text-[11px] font-bold text-zinc-300 flex items-center gap-1.5">
            <Icon name="PlusCircle" size={12} className="text-emerald-400" />
            Register New Menu Tree
          </h4>
          
          <form onSubmit={handleAddMenuSubmit} className="flex flex-col gap-2.5">
            {menuFormError && (
              <div className="p-2 rounded bg-rose-500/15 border border-rose-500/25 text-[10px] text-rose-400 font-medium">
                {menuFormError}
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-[8px] font-bold text-zinc-550 uppercase">Unique ID slug</span>
                <input
                  type="text"
                  required
                  value={menuFormData.id}
                  onChange={e => setMenuFormData(prev => ({ ...prev, id: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '') }))}
                  placeholder="e.g. settings-nav"
                  className="px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/40"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[8px] font-bold text-zinc-550 uppercase">Display Title</span>
                <input
                  type="text"
                  required
                  value={menuFormData.name}
                  onChange={e => setMenuFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Settings Hub"
                  className="px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/40"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[8px] font-bold text-zinc-550 uppercase">Description Details</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={menuFormData.description}
                  onChange={e => setMenuFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="e.g. Operations and dynamic configs..."
                  className="flex-1 px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/40"
                />
                <button
                  type="submit"
                  className="px-3 rounded bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1 transition"
                >
                  <Icon name="Plus" size={13} /> Add
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* 2. Middle Pane: Tree Visualizer */}
      <div className="xl:col-span-5 flex flex-col gap-3 bg-zinc-950/40 p-4 rounded-2xl border border-zinc-800/80">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-850">
          <div>
            <h3 className="text-xs font-bold text-zinc-250 uppercase tracking-wider flex items-center gap-1.5">
              <Icon name="Layers" size={13} className="text-indigo-400" />
              Hierarchical Map: <span className="text-emerald-400">{activeEditingMenu?.name}</span>
            </h3>
            <p className="text-[10px] text-zinc-600 mt-0.5">Visualize nesting for current active workspace</p>
          </div>
          <button
            type="button"
            onClick={resetNodeForm}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-[10px] text-zinc-300 font-semibold flex items-center gap-1 transition"
          >
            <Icon name="Plus" size={11} /> Root Node
          </button>
        </div>

        <div className="flex flex-col max-h-[460px] overflow-y-auto pr-1 gap-0.5">
          {selectedMenuItems.length === 0 ? (
            <div className="py-16 text-center text-zinc-650 text-[11px] italic">
              No menu nodes seed. Register a root node in panel on right to start tree!
            </div>
          ) : (
            renderTreeList(undefined, 0)
          )}
        </div>
      </div>

      {/* 3. Right Pane: Form Node Editor */}
      <div className="xl:col-span-3 bg-zinc-950/40 p-4 rounded-2xl border border-zinc-800/80 h-fit">
        <h3 className="text-xs font-bold text-zinc-250 uppercase tracking-wider pb-2 border-b border-zinc-850 flex items-center gap-1.5">
          <Icon name={isEditingNode ? 'Edit' : 'PlusCircle'} className="text-emerald-400 animate-pulse" size={13} />
          {isEditingNode ? 'Modify Menu Node' : 'Register Menu Node'}
        </h3>

        <form onSubmit={handleNodeSubmit} className="mt-3 flex flex-col gap-3">
          {nodeFormError && (
            <div className="p-2 rounded bg-rose-500/15 border border-rose-500/25 text-[10px] text-rose-400 font-medium">
              {nodeFormError}
            </div>
          )}

          {/* ID field */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-bold text-zinc-550 uppercase">Numeric Node ID</span>
            <input
              type="text"
              required
              disabled={isEditingNode}
              value={nodeFormData.id}
              onChange={e => setNodeFormData(prev => ({ ...prev, id: e.target.value.replace(/[^0-9]/g, '') }))}
              placeholder="e.g. 101"
              className="px-2.5 py-2 rounded bg-zinc-900 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/40 disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          {/* Label field */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-bold text-zinc-550 uppercase">Display Label</span>
            <input
              type="text"
              required
              value={nodeFormData.label}
              onChange={e => setNodeFormData(prev => ({ ...prev, label: e.target.value }))}
              placeholder="e.g. User Directory"
              className="px-2.5 py-2 rounded bg-zinc-900 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/40"
            />
          </div>

          {/* Path field */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-bold text-zinc-550 uppercase">Target Route Path</span>
              <span className="text-[8px] text-zinc-600 lowercase italic">Optional</span>
            </div>
            <input
              type="text"
              value={nodeFormData.path}
              onChange={e => setNodeFormData(prev => ({ ...prev, path: e.target.value }))}
              placeholder="e.g. /users/directory"
              className="px-2.5 py-2 rounded bg-zinc-900 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/40"
            />
          </div>

          {/* Icon selector */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-bold text-zinc-550 uppercase">Display Icon</span>
            <div className="grid grid-cols-6 gap-1 bg-zinc-900/50 p-1.5 rounded-xl border border-zinc-850">
              {AVAILABLE_ICONS.map(icon => (
                <button
                  type="button"
                  key={icon}
                  onClick={() => setNodeFormData(prev => ({ ...prev, icon }))}
                  className={`
                    p-1.5 rounded flex items-center justify-center transition border
                    ${nodeFormData.icon === icon 
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-450 glow-primary' 
                      : 'border-transparent text-zinc-650 hover:text-zinc-400 hover:bg-zinc-850/50'
                    }
                  `}
                >
                  <Icon name={icon} size={13} />
                </button>
              ))}
            </div>
          </div>

          {/* Parent Node Category selector */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-bold text-zinc-550 uppercase">Parent Node Category</span>
            <select
              value={nodeFormData.parentId}
              onChange={e => setNodeFormData(prev => ({ ...prev, parentId: e.target.value }))}
              className="px-2 py-2 rounded bg-zinc-900 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/40 cursor-pointer"
            >
              <option value="">[None - Set as Root]</option>
              {selectedMenuItems
                // Cannot reparent to self when editing
                .filter(item => !isEditingNode || item.id !== editNodeId)
                .map(item => (
                  <option key={item.id} value={item.id}>
                    {item.label} (#{item.id})
                  </option>
                ))}
            </select>
          </div>

          {/* Sorting index */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-bold text-zinc-550 uppercase">Sorting Index</span>
            <input
              type="number"
              min="1"
              required
              value={nodeFormData.sort_order}
              onChange={e => setNodeFormData(prev => ({ ...prev, sort_order: Number(e.target.value) }))}
              className="px-2.5 py-2 rounded bg-zinc-900 border border-zinc-850 text-xs text-zinc-200 focus:outline-none"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 mt-1">
            <button
              type="submit"
              className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Icon name="Check" size={13} />
              {isEditingNode ? 'Update' : 'Add Node'}
            </button>
            {isEditingNode && (
              <button
                type="button"
                onClick={resetNodeForm}
                className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-500 hover:text-zinc-200 text-xs font-semibold transition"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

    </div>
  );
}
