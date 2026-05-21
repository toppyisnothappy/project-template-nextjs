'use client';

import { useState } from 'react';
import { User, Group, GroupPermissions, UserOverrides } from '../types';
import { MenuItem, MenuConfig } from '../../menu/types';
import Icon from '../../menu/components/Icon';
import { evaluateMenuAccess } from '../data';

interface PermissionsConsoleProps {
  users: User[];
  groups: Group[];
  groupPermissions: GroupPermissions;
  userOverrides: UserOverrides;
  flatItems: MenuItem[];
  onUpdateUsers: (users: User[]) => void;
  onUpdateGroups: (groups: Group[]) => void;
  onUpdateGroupPermissions: (perms: GroupPermissions) => void;
  onUpdateUserOverrides: (overrides: UserOverrides) => void;
  menus: MenuConfig[];
}

export default function PermissionsConsole({
  users,
  groups,
  groupPermissions,
  userOverrides,
  flatItems,
  onUpdateUsers,
  onUpdateGroups,
  onUpdateGroupPermissions,
  onUpdateUserOverrides,
  menus,
}: PermissionsConsoleProps) {
  // Tabs: 'users' | 'matrix' | 'overrides'
  const [activeSubTab, setActiveSubTab] = useState<'users' | 'matrix' | 'overrides'>('users');

  // Multi-menu permissions filtering
  const [activeMenuIdForPermissions, setActiveMenuIdForPermissions] = useState<string>('menu-main');

  // Scalable Matrix Views & Search filtering
  const [matrixViewMode, setMatrixViewMode] = useState<'group-centric' | 'comparison'>('group-centric');
  const [selectedGroupIdForMatrix, setSelectedGroupIdForMatrix] = useState<string>('');
  const [groupSearchQuery, setGroupSearchQuery] = useState<string>('');


  // Form states for creating a new user
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    avatarColor: 'indigo',
    groupIds: [] as string[],
  });

  // Form states for creating a new group
  const [newGroup, setNewGroup] = useState({
    id: '',
    name: '',
    description: '',
    color: 'emerald',
  });

  // Edit group states
  const [isEditingGroupDetails, setIsEditingGroupDetails] = useState(false);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupDescription, setEditGroupDescription] = useState('');
  const [editGroupColor, setEditGroupColor] = useState('emerald');

  const [selectedGroupIdForMemberEdit, setSelectedGroupIdForMemberEdit] = useState<string>(groups[0]?.id || '');
  const [selectedOverrideUserId, setSelectedOverrideUserId] = useState<string>(users[0]?.id || '');
  const [userFormError, setUserFormError] = useState('');
  const [groupFormError, setGroupFormError] = useState('');

  // 1. Handlers for User roster and group assignments
  const handleToggleGroupForUser = (userId: string, groupId: string) => {
    const updated = users.map(u => {
      if (u.id === userId) {
        const exists = u.groupIds.includes(groupId);
        const groupIds = exists
          ? u.groupIds.filter(id => id !== groupId)
          : [...u.groupIds, groupId];
        return { ...u, groupIds };
      }
      return u;
    });
    onUpdateUsers(updated);
  };

  const handleAddUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError('');

    if (!newUser.name.trim() || !newUser.email.trim()) {
      setUserFormError('Name and Email are required.');
      return;
    }

    const emailExists = users.some(u => u.email.toLowerCase() === newUser.email.toLowerCase().trim());
    if (emailExists) {
      setUserFormError('User with this email already exists.');
      return;
    }

    const generatedId = `usr-${Date.now()}`;
    const userToAdd: User = {
      id: generatedId,
      name: newUser.name.trim(),
      email: newUser.email.trim(),
      groupIds: newUser.groupIds,
      avatarColor: newUser.avatarColor,
    };

    onUpdateUsers([...users, userToAdd]);
    setNewUser({
      name: '',
      email: '',
      avatarColor: 'indigo',
      groupIds: [],
    });
  };

  // 2. Handlers for Group creation & memberships
  const handleAddGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGroupFormError('');

    const trimmedId = newGroup.id.toLowerCase().trim().replace(/[^a-z0-9-_]/g, '');
    const cleanId = `grp-${trimmedId}`;

    if (!trimmedId || !newGroup.name.trim() || !newGroup.description.trim()) {
      setGroupFormError('ID key, display name, and details are required.');
      return;
    }

    const idExists = groups.some(g => g.id === cleanId);
    if (idExists) {
      setGroupFormError(`Group ID key "${trimmedId}" already exists.`);
      return;
    }

    const groupToAdd: Group = {
      id: cleanId,
      name: newGroup.name.trim(),
      description: newGroup.description.trim(),
      color: newGroup.color,
    };

    // Update group list state
    onUpdateGroups([...groups, groupToAdd]);

    // Initialize group permissions state with access to Dashboard by default
    onUpdateGroupPermissions({
      ...groupPermissions,
      [cleanId]: [1],
    });

    // Reset form
    setNewGroup({
      id: '',
      name: '',
      description: '',
      color: 'emerald',
    });

    // Select the new group for editing members automatically
    setSelectedGroupIdForMemberEdit(cleanId);
    setIsEditingGroupDetails(false);
  };

  const handleStartEditGroup = (group: Group) => {
    setEditGroupName(group.name);
    setEditGroupDescription(group.description);
    setEditGroupColor(group.color);
    setIsEditingGroupDetails(true);
  };

  const handleSaveGroupDetails = (groupId: string, updatedName: string, updatedDescription: string, updatedColor: string) => {
    const updatedGroups = groups.map(g => {
      if (g.id === groupId) {
        return {
          ...g,
          name: updatedName.trim(),
          description: updatedDescription.trim(),
          color: updatedColor,
        };
      }
      return g;
    });
    onUpdateGroups(updatedGroups);
    setIsEditingGroupDetails(false);
  };

  const handleDeleteGroup = (groupId: string) => {
    // 1. Remove group from groups list
    const updatedGroups = groups.filter(g => g.id !== groupId);
    onUpdateGroups(updatedGroups);

    // 2. Remove group from all users
    const updatedUsers = users.map(u => ({
      ...u,
      groupIds: u.groupIds.filter(id => id !== groupId),
    }));
    onUpdateUsers(updatedUsers);

    // 3. Remove from groupPermissions
    const updatedPerms = { ...groupPermissions };
    delete updatedPerms[groupId];
    onUpdateGroupPermissions(updatedPerms);

    // 4. Reset active editing group selection
    const nextGroup = updatedGroups[0]?.id || '';
    setSelectedGroupIdForMemberEdit(nextGroup);
    setSelectedGroupIdForMatrix(nextGroup);
    setIsEditingGroupDetails(false);
  };

  // 3. Handlers for Permission Matrix toggles
  const handleToggleMatrixCell = (groupId: string, menuItemId: number) => {
    const allowed = groupPermissions[groupId] || [];
    const exists = allowed.includes(menuItemId);
    const updatedAllowed = exists
      ? allowed.filter(id => id !== menuItemId)
      : [...allowed, menuItemId];

    onUpdateGroupPermissions({
      ...groupPermissions,
      [groupId]: updatedAllowed,
    });
  };

  const handleGrantAllForGroup = (groupId: string, menuId: string) => {
    const currentMenuNodeIds = flatItems
      .filter(item => (item.menuId || 'menu-main') === menuId)
      .map(item => item.id);
    const existing = groupPermissions[groupId] || [];
    const updated = Array.from(new Set([...existing, ...currentMenuNodeIds]));
    onUpdateGroupPermissions({
      ...groupPermissions,
      [groupId]: updated,
    });
  };

  const handleRevokeAllForGroup = (groupId: string, menuId: string) => {
    const currentMenuNodeIds = flatItems
      .filter(item => (item.menuId || 'menu-main') === menuId)
      .map(item => item.id);
    const existing = groupPermissions[groupId] || [];
    const updated = existing.filter(id => !currentMenuNodeIds.includes(id));
    onUpdateGroupPermissions({
      ...groupPermissions,
      [groupId]: updated,
    });
  };

  // 4. Handlers for User Overrides toggles
  const handleSetOverride = (userId: string, menuItemId: number, directive: 'allow' | 'deny' | 'inherit') => {
    const userMap = userOverrides[userId] || {};
    const updatedMap = { ...userMap };

    if (directive === 'inherit') {
      delete updatedMap[menuItemId];
    } else {
      updatedMap[menuItemId] = directive;
    }

    onUpdateUserOverrides({
      ...userOverrides,
      [userId]: updatedMap,
    });
  };

  // Helper: Get avatar color class
  const getAvatarColorClass = (color: string) => {
    switch (color) {
      case 'emerald': return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';
      case 'indigo': return 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400';
      case 'amber': return 'bg-amber-500/10 border-amber-500/30 text-amber-400';
      case 'rose': return 'bg-rose-500/10 border-rose-500/30 text-rose-400';
      case 'sky': return 'bg-sky-500/10 border-sky-500/30 text-sky-400';
      default: return 'bg-zinc-800 border-zinc-700 text-zinc-300';
    }
  };

  const getGroupBadgeColor = (color: string) => {
    switch (color) {
      case 'emerald': return 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400';
      case 'indigo': return 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400';
      case 'amber': return 'bg-amber-500/10 border border-amber-500/20 text-amber-400';
      case 'rose': return 'bg-rose-500/10 border border-rose-500/20 text-rose-400';
      case 'sky': return 'bg-sky-500/10 border border-sky-500/20 text-sky-400';
      default: return 'bg-zinc-800 border border-zinc-700 text-zinc-400';
    }
  };

  const selectedOverrideUser = users.find(u => u.id === selectedOverrideUserId) || users[0];
  const activeEditingGroup = groups.find(g => g.id === selectedGroupIdForMemberEdit) || groups[0];

  return (
    <div className="p-6 flex flex-col gap-6 animate-slide-in">
      {/* Sub tabs header */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <div>
          <h2 className="text-base font-bold text-zinc-100">Permissions Console</h2>
          <p className="text-[11px] text-zinc-500">Govern user memberships, group roles, and granular overrides</p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-zinc-950 border border-zinc-800">
          <button
            type="button"
            onClick={() => setActiveSubTab('users')}
            className={`
              px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition
              ${activeSubTab === 'users'
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-300'
              }
            `}
          >
            <Icon name="Users" size={13} />
            User Memberships
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('matrix')}
            className={`
              px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition
              ${activeSubTab === 'matrix'
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-300'
              }
            `}
          >
            <Icon name="Grid" size={13} />
            Role Permission Matrix
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('overrides')}
            className={`
              px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition
              ${activeSubTab === 'overrides'
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-300'
              }
            `}
          >
            <Icon name="Sliders" size={13} />
            User Overrides
          </button>
        </div>
      </div>

      {/* Roster & Memberships Tab */}
      {activeSubTab === 'users' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* User Roster Table (Left Column) */}
          <div className="xl:col-span-6 flex flex-col gap-4 bg-zinc-950/40 p-5 rounded-2xl border border-zinc-800/80">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                <Icon name="Users" size={13} className="text-emerald-400" />
                User Profiles ({users.length})
              </h3>
            </div>

            <div className="overflow-x-auto max-h-[480px]">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500 font-semibold bg-zinc-950/30">
                    <th className="p-3">User Node</th>
                    <th className="p-3">Assigned Groups (Toggles)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {users.map(user => (
                    <tr key={user.id} className="hover:bg-zinc-900/10 transition-colors">
                      {/* User Profile */}
                      <td className="p-3 flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full border flex items-center justify-center font-bold text-[10px] uppercase select-none ${getAvatarColorClass(user.avatarColor)}`}>
                          {user.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                        </div>
                        <div>
                          <div className="font-semibold text-zinc-200 flex items-center gap-1.5">
                            {user.name}
                          </div>
                          <div className="text-[10px] text-zinc-500 font-mono">{user.email}</div>
                        </div>
                      </td>

                      {/* Group Checkboxes (Many-to-Many) */}
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {groups.map(group => {
                            const isMember = user.groupIds.includes(group.id);
                            return (
                              <button
                                key={group.id}
                                type="button"
                                onClick={() => handleToggleGroupForUser(user.id, group.id)}
                                className={`
                                  px-2 py-0.5 rounded border text-[10px] transition duration-150 flex items-center gap-1
                                  ${isMember
                                    ? getGroupBadgeColor(group.color) + ' font-semibold'
                                    : 'border-zinc-800 bg-zinc-900/20 text-zinc-550 hover:text-zinc-300'
                                  }
                                `}
                              >
                                {group.name.split(' ')[0]}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Quick Add User Form Inline */}
            <div className="mt-4 pt-4 border-t border-zinc-800/50">
              <h4 className="text-[11px] font-bold text-zinc-300 mb-3 flex items-center gap-1">
                <Icon name="Plus" size={12} className="text-emerald-400" /> Fast User Register
              </h4>
              <form onSubmit={handleAddUserSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  value={newUser.name}
                  onChange={e => setNewUser(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Full Name"
                  className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-850 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/40 transition"
                />
                <input
                  type="email"
                  required
                  value={newUser.email}
                  onChange={e => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="Email"
                  className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-850 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/40 transition"
                />
                <button
                  type="submit"
                  className="py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1 transition"
                >
                  <Icon name="UserPlus" size={13} /> Add User
                </button>
              </form>
              {userFormError && (
                <div className="mt-2 text-[10px] text-rose-450">{userFormError}</div>
              )}
            </div>
          </div>

          {/* Group-centric Roster & Member Editor (Right Column) */}
          <div className="xl:col-span-6 flex flex-col gap-4 bg-zinc-950/40 p-5 rounded-2xl border border-zinc-800/80">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Icon name="Shield" size={13} className="text-indigo-400" />
                Group Directory & Members ({groups.length})
              </span>
            </h3>

            {/* Split panel: Select a group, show details & user checkbox checklist */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Group List Left */}
              <div className="md:col-span-5 flex flex-col gap-1.5 max-h-[300px] overflow-y-auto pr-1">
                {groups.map(group => {
                  const isActive = group.id === selectedGroupIdForMemberEdit;
                  const memberCount = users.filter(u => u.groupIds.includes(group.id)).length;

                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => {
                        setSelectedGroupIdForMemberEdit(group.id);
                        setIsEditingGroupDetails(false);
                      }}
                      className={`
                        w-full p-2.5 rounded-xl border text-left transition duration-150 flex items-center justify-between
                        ${isActive
                          ? 'border-indigo-500/40 bg-indigo-500/5 text-zinc-100'
                          : 'border-zinc-800 bg-zinc-900/20 text-zinc-400 hover:text-zinc-200'
                        }
                      `}
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-semibold">{group.name}</span>
                        <span className="text-[9px] text-zinc-550 font-mono">{group.id}</span>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.25 rounded-full bg-zinc-800 border border-zinc-700/60 font-mono font-bold text-zinc-350">
                        {memberCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Members checkboard list Right */}
              <div className="md:col-span-7 bg-zinc-900/20 border border-zinc-800/60 p-3.5 rounded-xl flex flex-col gap-3">
                {activeEditingGroup && (
                  <>
                    {!isEditingGroupDetails ? (
                      <div className="pb-2 border-b border-zinc-800 flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-zinc-200">{activeEditingGroup.name}</h4>
                            <span className={`px-1.5 py-0.25 text-[8.5px] font-semibold rounded border ${getGroupBadgeColor(activeEditingGroup.color)}`}>
                              {activeEditingGroup.color}
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-550 mt-1 leading-normal italic">{activeEditingGroup.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStartEditGroup(activeEditingGroup)}
                          className="p-1 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-indigo-400 hover:border-indigo-500/35 transition"
                          title="Edit Group Details"
                        >
                          <Icon name="Edit" size={11} />
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSaveGroupDetails(activeEditingGroup.id, editGroupName, editGroupDescription, editGroupColor);
                        }}
                        className="pb-2 border-b border-zinc-800 flex flex-col gap-2.5"
                      >
                        <div className="text-[9px] font-bold text-indigo-450 uppercase tracking-wider flex items-center gap-1">
                          <Icon name="Settings" size={10} /> Edit Group Config
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <span className="text-[8px] font-semibold text-zinc-500 uppercase">Role Name</span>
                            <input
                              type="text"
                              required
                              value={editGroupName}
                              onChange={e => setEditGroupName(e.target.value)}
                              className="px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-150 focus:outline-none focus:border-indigo-500/40 transition"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[8px] font-semibold text-zinc-500 uppercase">Accent Style</span>
                            <select
                              value={editGroupColor}
                              onChange={e => setEditGroupColor(e.target.value)}
                              className="px-1 py-1 rounded bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-150 focus:outline-none focus:border-indigo-500/40 transition"
                            >
                              <option value="emerald">🟢 Emerald</option>
                              <option value="indigo">🔵 Indigo</option>
                              <option value="amber">🟡 Amber</option>
                              <option value="rose">🔴 Rose</option>
                              <option value="sky">🌐 Sky</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1">
                          <span className="text-[8px] font-semibold text-zinc-500 uppercase">Description</span>
                          <input
                            type="text"
                            required
                            value={editGroupDescription}
                            onChange={e => setEditGroupDescription(e.target.value)}
                            className="px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-150 focus:outline-none focus:border-indigo-500/40 transition"
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteGroup(activeEditingGroup.id)}
                            className="px-2 py-1 rounded bg-rose-500/10 border border-rose-500/20 text-rose-450 hover:bg-rose-500/20 text-[9px] font-bold flex items-center gap-1 transition"
                            title="Delete Group"
                          >
                            <Icon name="Trash" size={10} /> Delete Group
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setIsEditingGroupDetails(false)}
                              className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-[9px] font-semibold transition"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-2.5 py-1 rounded bg-indigo-500 hover:bg-indigo-400 text-zinc-100 text-[9px] font-bold flex items-center gap-1 transition"
                            >
                              <Icon name="Check" size={10} /> Save
                            </button>
                          </div>
                        </div>
                      </form>
                    )}

                    <div>
                      <span className="text-[9px] font-bold text-zinc-500 tracking-wider uppercase block mb-2">
                        Check to Add User to {activeEditingGroup.name}
                      </span>

                      <div className="flex flex-col gap-2 max-h-[160px] overflow-y-auto pr-1">
                        {users.map(user => {
                          const isMember = user.groupIds.includes(activeEditingGroup.id);
                          return (
                            <label
                              key={user.id}
                              className="flex items-center justify-between p-1.5 rounded bg-zinc-950/40 border border-zinc-850/50 text-[11px] text-zinc-300 hover:text-zinc-100 hover:bg-zinc-900/30 cursor-pointer select-none"
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isMember}
                                  onChange={() => handleToggleGroupForUser(user.id, activeEditingGroup.id)}
                                  className="rounded border-zinc-850 text-emerald-500 focus:ring-emerald-500 w-3 h-3"
                                />
                                <span>{user.name}</span>
                              </div>
                              <span className="text-[9px] text-zinc-550 font-mono">{user.email}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Create New Group Form */}
            <div className="mt-2 pt-4 border-t border-zinc-800/50">
              <h4 className="text-[11px] font-bold text-zinc-250 mb-3 flex items-center gap-1.5">
                <Icon name="PlusCircle" size={13} className="text-indigo-400" />
                Register New Group / Role Configuration
              </h4>
              
              <form onSubmit={handleAddGroupSubmit} className="flex flex-col gap-3">
                {groupFormError && (
                  <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[10px] text-rose-450">
                    {groupFormError}
                  </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <span className="text-[9px] font-semibold text-zinc-500 uppercase">Group Key ID</span>
                    <input
                      type="text"
                      required
                      value={newGroup.id}
                      onChange={e => setNewGroup(prev => ({ ...prev, id: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '') }))}
                      placeholder="e.g. dev-lead"
                      className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-850 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500/40 transition"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[9px] font-semibold text-zinc-500 uppercase">Role Name</span>
                    <input
                      type="text"
                      required
                      value={newGroup.name}
                      onChange={e => setNewGroup(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g. Lead Engineer"
                      className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-850 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500/40 transition"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[9px] font-semibold text-zinc-500 uppercase">Accent Style</span>
                    <select
                      value={newGroup.color}
                      onChange={e => setNewGroup(prev => ({ ...prev, color: e.target.value }))}
                      className="px-2 py-2 rounded-xl bg-zinc-900 border border-zinc-850 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500/40 transition"
                    >
                      <option value="emerald">🟢 Emerald (Admin)</option>
                      <option value="indigo">🔵 Indigo (Developer)</option>
                      <option value="amber">🟡 Amber (Moderator)</option>
                      <option value="rose">🔴 Rose (Restricted)</option>
                      <option value="sky">🌐 Sky (External)</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-semibold text-zinc-500 uppercase">Group Description</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={newGroup.description}
                      onChange={e => setNewGroup(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="e.g. Read-write access to system operations nodes..."
                      className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-850 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500/40 transition"
                    />
                    <button
                      type="submit"
                      className="px-4 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-zinc-100 font-bold text-xs flex items-center justify-center gap-1 transition"
                    >
                      <Icon name="Unlock" size={13} /> Add Group
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Role Permission Matrix Tab */}
      {activeSubTab === 'matrix' && (() => {
        const activeGroupIdForMatrix = selectedGroupIdForMatrix || groups[0]?.id || '';
        const activeGroupForMatrix = groups.find(g => g.id === activeGroupIdForMatrix) || groups[0];
        
        // Node lists and metrics
        const currentMenuNodes = flatItems.filter(item => (item.menuId || 'menu-main') === activeMenuIdForPermissions);

        // Filter groups by search query
        const filteredGroups = groups.filter(g => 
          g.name.toLowerCase().includes(groupSearchQuery.toLowerCase()) || 
          g.id.toLowerCase().includes(groupSearchQuery.toLowerCase())
        );

        // Visual tree rendering for group-centric view
        const renderGroupCentricTree = (parentId: number | undefined, depth: number = 0) => {
          const levelItems = currentMenuNodes
            .filter(item => item.parentId === parentId)
            .sort((a, b) => a.sort_order - b.sort_order);

          if (levelItems.length === 0 && depth === 0) return null;

          return levelItems.map(item => {
            const hasChildren = currentMenuNodes.some(child => child.parentId === item.id);
            const isGranted = (groupPermissions[activeGroupIdForMatrix] || []).includes(item.id);

            return (
              <div key={item.id} className="flex flex-col w-full">
                <div 
                  onClick={() => handleToggleMatrixCell(activeGroupIdForMatrix, item.id)}
                  style={{ paddingLeft: `${depth * 1.5 + 0.75}rem` }}
                  className={`
                    flex items-center justify-between p-3.5 my-0.5 rounded-xl border cursor-pointer select-none transition-all duration-200
                    hover:bg-zinc-900/40 group
                    ${isGranted 
                      ? 'border-emerald-500/20 bg-emerald-500/5 text-zinc-150' 
                      : 'border-zinc-850 bg-zinc-950/20 text-zinc-450'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    {depth > 0 && (
                      <span className="text-zinc-700 font-mono select-none">└──</span>
                    )}
                    
                    <div className={`
                      w-7.5 h-7.5 rounded-lg flex items-center justify-center border transition duration-200
                      ${isGranted 
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-450 shadow-sm shadow-emerald-500/5' 
                        : 'bg-zinc-900 border-zinc-800 text-zinc-550'
                      }
                    `}>
                      <Icon name={item.icon || 'HelpCircle'} size={14} />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-semibold tracking-wide transition duration-150 ${isGranted ? 'text-zinc-200' : 'text-zinc-450 group-hover:text-zinc-300'}`}>
                          {item.label}
                        </span>
                        <span className="text-[9px] px-1 py-0.25 rounded bg-zinc-900 border border-zinc-850 text-zinc-650 font-mono">
                          #{item.id}
                        </span>
                      </div>
                      {item.path && (
                        <div className="text-[10px] text-zinc-600 font-mono mt-0.5">/{item.path}</div>
                      )}
                    </div>
                  </div>

                  {/* Toggle Switch styling */}
                  <div className="flex items-center gap-2.5">
                    <span className={`text-[10px] font-mono font-bold tracking-wide transition-colors ${isGranted ? 'text-emerald-400' : 'text-zinc-600'}`}>
                      {isGranted ? 'Access Granted' : 'Access Denied'}
                    </span>
                    <button
                      type="button"
                      className={`
                        w-9 h-5 rounded-full p-0.5 transition duration-200 relative border
                        ${isGranted 
                          ? 'bg-emerald-500 border-emerald-400' 
                          : 'bg-zinc-850 border-zinc-800'
                        }
                      `}
                    >
                      <div className={`
                        w-3.5 h-3.5 rounded-full bg-zinc-950 transition-transform duration-200 flex items-center justify-center
                        ${isGranted ? 'translate-x-4 text-emerald-400' : 'translate-x-0 text-zinc-600'}
                      `}>
                        <Icon name={isGranted ? 'Check' : 'Lock'} size={8} />
                      </div>
                    </button>
                  </div>
                </div>

                {hasChildren && renderGroupCentricTree(item.id, depth + 1)}
              </div>
            );
          });
        };

        return (
          <div className="flex flex-col gap-5 animate-slide-in">
            
            {/* Control Bar: Selector for Menu and Dual Mode switcher */}
            <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-800/80 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 w-full md:w-auto">
                <div className="w-8.5 h-8.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center glow-primary">
                  <Icon name="Grid" className="text-indigo-400" size={17} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-widest">
                    Role Permission Matrix
                  </h3>
                  <p className="text-[10px] text-zinc-550">Govern visible routes for role groups dynamically</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
                {/* Menu tree selector */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                    Menu:
                  </span>
                  <div className="relative">
                    <select
                      value={activeMenuIdForPermissions}
                      onChange={(e) => setActiveMenuIdForPermissions(e.target.value)}
                      className="pl-3 pr-8 py-1.5 rounded-xl bg-zinc-900 border border-zinc-805 text-xs font-semibold text-zinc-200 focus:outline-none appearance-none cursor-pointer"
                    >
                      {menus.map(m => (
                        <option key={m.id} value={m.id}>
                          📁 {m.name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
                      <Icon name="ChevronDown" size={11} />
                    </div>
                  </div>
                </div>

                <div className="h-4 w-px bg-zinc-800 hidden sm:block" />

                {/* View switcher: Group-centric vs Full Matrix */}
                <div className="flex p-0.5 rounded-xl bg-zinc-900 border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setMatrixViewMode('group-centric')}
                    className={`
                      px-3 py-1 rounded-lg text-[10.5px] font-bold transition flex items-center gap-1.5
                      ${matrixViewMode === 'group-centric'
                        ? 'bg-zinc-800 text-zinc-150'
                        : 'text-zinc-550 hover:text-zinc-350'
                      }
                    `}
                  >
                    <Icon name="Shield" size={11} />
                    Group Roster ({groups.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatrixViewMode('comparison')}
                    className={`
                      px-3 py-1 rounded-lg text-[10.5px] font-bold transition flex items-center gap-1.5
                      ${matrixViewMode === 'comparison'
                        ? 'bg-zinc-800 text-zinc-150'
                        : 'text-zinc-550 hover:text-zinc-350'
                      }
                    `}
                  >
                    <Icon name="Grid" size={11} />
                    Grid Comparison
                  </button>
                </div>
              </div>
            </div>

            {/* View Mode 1: Group-Centric (Perfect for Many Groups) */}
            {matrixViewMode === 'group-centric' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                
                {/* Left pane: Groups list directory */}
                <div className="xl:col-span-4 bg-zinc-950/40 p-4 rounded-2xl border border-zinc-800/80 flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-zinc-550 tracking-wider uppercase">
                        Roles & Groups
                      </span>
                      <span className="text-[9px] text-zinc-600 font-mono">
                        {filteredGroups.length} shown
                      </span>
                    </div>
                    {/* Search bar inside group list */}
                    <div className="relative">
                      <input
                        type="text"
                        value={groupSearchQuery}
                        onChange={e => setGroupSearchQuery(e.target.value)}
                        placeholder="Search groups/roles..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-850 text-xs text-zinc-300 focus:outline-none focus:border-indigo-500/40 transition placeholder:text-zinc-600"
                      />
                      <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-650 pointer-events-none">
                        <Icon name="Search" size={11} />
                      </div>
                      {groupSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setGroupSearchQuery('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-550 hover:text-zinc-300 transition text-[9px] font-bold font-mono"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Dynamic Group list cards */}
                  <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto pr-1">
                    {filteredGroups.length === 0 ? (
                      <div className="py-12 text-center italic text-zinc-650 text-[11px]">
                        No groups match "{groupSearchQuery}"
                      </div>
                    ) : (
                      filteredGroups.map(group => {
                        const isActive = group.id === activeGroupIdForMatrix;
                        const authorizedCount = (groupPermissions[group.id] || []).filter(nodeId => 
                          currentMenuNodes.some(node => node.id === nodeId)
                        ).length;

                        return (
                          <div
                            key={group.id}
                            onClick={() => setSelectedGroupIdForMatrix(group.id)}
                            className={`
                              p-3 rounded-xl border cursor-pointer transition select-none flex flex-col gap-1.5 text-left
                              ${isActive
                                ? 'border-indigo-500/45 bg-indigo-500/5 text-zinc-150'
                                : 'border-zinc-900 bg-zinc-900/10 text-zinc-450 hover:border-zinc-800 hover:text-zinc-200'
                              }
                            `}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-xs font-bold">{group.name}</span>
                                <span className="text-[9px] text-zinc-600 font-mono">{group.id}</span>
                              </div>
                              <span className={`
                                text-[9.5px] px-1.5 py-0.5 rounded-md font-mono font-bold border transition
                                ${authorizedCount === 0
                                  ? 'bg-zinc-950 border-zinc-850 text-zinc-650'
                                  : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-450 glow-primary'
                                }
                              `}>
                                {authorizedCount} / {currentMenuNodes.length} nodes
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-550 leading-normal italic line-clamp-1">
                              {group.description}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Right pane: selected Group permissions tree */}
                <div className="xl:col-span-8 bg-zinc-950/40 p-4 rounded-2xl border border-zinc-800/80 flex flex-col gap-4">
                  {activeGroupForMatrix ? (
                    <>
                      {/* Active Roster Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-zinc-850 gap-3">
                        <div className="flex items-center gap-3">
                          <div className={`
                            w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs uppercase border
                            ${getAvatarColorClass(activeGroupForMatrix.color)}
                          `}>
                            {activeGroupForMatrix.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-zinc-200">{activeGroupForMatrix.name}</h4>
                              <span className={`px-2 py-0.25 text-[8.5px] font-semibold tracking-wider rounded border uppercase ${getGroupBadgeColor(activeGroupForMatrix.color)}`}>
                                {activeGroupForMatrix.color}
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-550 mt-0.5 italic">{activeGroupForMatrix.description}</p>
                          </div>
                        </div>

                        {/* Global Actions */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleGrantAllForGroup(activeGroupForMatrix.id, activeMenuIdForPermissions)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-[10px] font-bold flex items-center gap-1.5 transition"
                            title="Unlock all node items in this menu config"
                          >
                            <Icon name="Unlock" size={11} /> Grant All
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevokeAllForGroup(activeGroupForMatrix.id, activeMenuIdForPermissions)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-400 hover:bg-rose-500/20 text-[10px] font-bold flex items-center gap-1.5 transition"
                            title="Block all node items in this menu config"
                          >
                            <Icon name="Lock" size={11} /> Block All
                          </button>
                        </div>
                      </div>

                      {/* Tree Render */}
                      <div className="flex flex-col gap-0.5 max-h-[380px] overflow-y-auto pr-1">
                        {currentMenuNodes.length === 0 ? (
                          <div className="py-16 text-center italic text-zinc-650 text-[11px]">
                            No menu items are registered for this menu profile. Visit Hierarchy Manager!
                          </div>
                        ) : (
                          renderGroupCentricTree(undefined, 0)
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="py-20 text-center italic text-zinc-650 text-[11.5px]">
                      Select a group on the left roster to manage visibility configurations
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* View Mode 2: Full Table Comparison Grid (Optimized with Sticky Cols & Column Filtering) */}
            {matrixViewMode === 'comparison' && (
              <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-800/80 flex flex-col gap-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-850">
                  <span className="text-[10px] font-bold text-zinc-550 uppercase tracking-widest">
                    Multi-Role Comparison Grid
                  </span>
                  
                  {/* Column filter search inside grid view */}
                  <div className="relative w-full sm:w-64">
                    <input
                      type="text"
                      value={groupSearchQuery}
                      onChange={e => setGroupSearchQuery(e.target.value)}
                      placeholder="Filter column roles..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-850 text-xs text-zinc-300 focus:outline-none focus:border-indigo-500/40 transition placeholder:text-zinc-600"
                    />
                    <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-650 pointer-events-none">
                      <Icon name="Search" size={11} />
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-zinc-850/80">
                  <table className="w-full text-left border-collapse text-[12px] table-auto">
                    <thead>
                      <tr className="border-b border-zinc-850 text-zinc-450 bg-zinc-950/50">
                        {/* Sticky Left locked column */}
                        <th className="p-3 sticky left-0 bg-zinc-950 z-20 font-bold border-r border-zinc-800 min-w-[200px] shadow-[3px_0_10px_rgba(0,0,0,0.4)]">
                          Menu Node Item (Sticky)
                        </th>
                        {filteredGroups.map(group => (
                          <th key={group.id} className="p-3 text-center min-w-[130px] border-r border-zinc-850 last:border-0">
                            <div className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold border ${getGroupBadgeColor(group.color)}`}>
                              {group.name}
                            </div>
                          </th>
                        ))}
                        {filteredGroups.length === 0 && (
                          <th className="p-3 text-center text-zinc-600 italic">No columns</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-850/40">
                      {currentMenuNodes.length === 0 ? (
                        <tr>
                          <td colSpan={filteredGroups.length + 1} className="py-16 text-center text-zinc-600 italic">
                            No menu items found for this selection
                          </td>
                        </tr>
                      ) : (
                        currentMenuNodes.map(item => {
                          const hasParent = item.parentId !== undefined;
                          return (
                            <tr key={item.id} className="hover:bg-zinc-900/10 transition-colors">
                              {/* Sticky left locked node title */}
                              <td className="p-3 sticky left-0 bg-zinc-950 z-10 border-r border-zinc-800 shadow-[3px_0_10px_rgba(0,0,0,0.4)] font-medium">
                                <div className="flex items-center gap-2.5">
                                  {hasParent && (
                                    <span className="text-zinc-700 ml-3.5 font-mono select-none">└──</span>
                                  )}
                                  <div className="w-6 h-6 rounded bg-zinc-900 border border-zinc-855 flex items-center justify-center text-zinc-400 select-none">
                                    <Icon name={item.icon || 'HelpCircle'} size={11} />
                                  </div>
                                  <div>
                                    <span className="font-semibold text-zinc-300">{item.label}</span>
                                    <span className="text-[8.5px] font-mono text-zinc-650 ml-1.5 bg-zinc-900/80 px-1 py-0.25 rounded border border-zinc-850 select-none">#{item.id}</span>
                                  </div>
                                </div>
                              </td>

                              {filteredGroups.map(group => {
                                const isGranted = (groupPermissions[group.id] || []).includes(item.id);
                                return (
                                  <td key={group.id} className="p-3 text-center border-r border-zinc-900/50 last:border-0">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleMatrixCell(group.id, item.id)}
                                      className={`
                                        w-7.5 h-7.5 rounded-lg flex items-center justify-center transition border mx-auto
                                        ${isGranted
                                          ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-450 glow-primary shadow-sm'
                                          : 'bg-zinc-900/60 border-zinc-855 text-zinc-700 hover:text-zinc-500 hover:border-zinc-800'
                                        }
                                      `}
                                      title={`${group.name} permission for ${item.label}`}
                                    >
                                      <Icon name={isGranted ? 'Unlock' : 'Lock'} size={13} />
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* User Overrides Tab */}
      {activeSubTab === 'overrides' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* User Selector Left Column */}
          <div className="lg:col-span-4 flex flex-col gap-4 bg-zinc-950/40 p-5 rounded-2xl border border-zinc-800/80">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Select Account</h3>
            <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
              {users.map(user => {
                const isActive = user.id === selectedOverrideUserId;
                const overridesCount = Object.keys(userOverrides[user.id] || {}).length;

                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => setSelectedOverrideUserId(user.id)}
                    className={`
                      w-full p-3 rounded-xl border flex items-center justify-between text-left transition duration-200
                      ${isActive
                        ? 'border-emerald-500/40 bg-emerald-500/5 text-zinc-200'
                        : 'border-zinc-800 bg-zinc-900/20 text-zinc-400 hover:bg-zinc-800/25 hover:text-zinc-350'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full border flex items-center justify-center font-bold text-[10px] uppercase select-none ${getAvatarColorClass(user.avatarColor)}`}>
                        {user.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                      </div>
                      <div>
                        <div className="font-semibold text-zinc-200 text-xs">{user.name}</div>
                        <div className="text-[9px] text-zinc-550 font-mono mt-0.5">{user.email}</div>
                      </div>
                    </div>
                    {overridesCount > 0 && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-450 font-mono font-bold">
                        {overridesCount} Direct
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Overrides Matrix Right Column */}
          <div className="lg:col-span-8 flex flex-col gap-4 bg-zinc-950/40 p-5 rounded-2xl border border-zinc-800/80">
            <div className="pb-3 border-b border-zinc-800 flex items-center justify-between flex-wrap gap-3">
              <div>
                <h3 className="text-xs font-bold text-zinc-200">
                  Granular Overrides: <span className="text-emerald-400">{selectedOverrideUser?.name}</span>
                </h3>
                <p className="text-[10px] text-zinc-500">Inject exclusive permissions that bypass role defaults</p>
              </div>

              {/* Menu Selector & Roles Display */}
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-zinc-550 uppercase tracking-wide">
                    Filter Menu:
                  </span>
                  <div className="relative">
                    <select
                      value={activeMenuIdForPermissions}
                      onChange={(e) => setActiveMenuIdForPermissions(e.target.value)}
                      className="pl-3 pr-8 py-1 rounded-xl bg-zinc-900 border border-zinc-850 text-xs font-semibold text-zinc-250 focus:outline-none appearance-none cursor-pointer"
                    >
                      {menus.map(m => (
                        <option key={m.id} value={m.id}>
                          📁 {m.name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
                      <Icon name="ChevronDown" size={10} />
                    </div>
                  </div>
                </div>

                <div className="flex gap-1 flex-wrap">
                  {selectedOverrideUser?.groupIds.map(gid => {
                    const grp = groups.find(g => g.id === gid);
                    return grp ? (
                      <span key={gid} className={`px-2 py-0.5 rounded text-[9px] font-semibold border ${getGroupBadgeColor(grp.color)}`}>
                        {grp.name}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
            </div>

            <div className="overflow-y-auto max-h-[420px] pr-1">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-zinc-850 text-zinc-500 font-semibold bg-zinc-950/30">
                    <th className="p-3">Menu Node</th>
                    <th className="p-3 text-center min-w-[280px]">Direct Overriding Rules</th>
                    <th className="p-3 text-center">Effective Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/40">
                  {flatItems
                    .filter(item => (item.menuId || 'menu-main') === activeMenuIdForPermissions)
                    .map(item => {
                    const status = evaluateMenuAccess(
                      item.id,
                      selectedOverrideUser,
                      groups,
                      groupPermissions,
                      userOverrides,
                      flatItems
                    );

                    const userMap = userOverrides[selectedOverrideUser.id] || {};
                    const currentDirective = userMap[item.id] || 'inherit';

                    return (
                      <tr key={item.id} className="hover:bg-zinc-900/10 transition-colors">
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                              <Icon name={item.icon || 'HelpCircle'} size={10} className="text-zinc-400" />
                            </div>
                            <span className="font-semibold text-zinc-300">{item.label}</span>
                          </div>
                        </td>

                        <td className="p-3 text-center">
                          <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
                            <button
                              type="button"
                              onClick={() => handleSetOverride(selectedOverrideUser.id, item.id, 'inherit')}
                              className={`
                                px-2.5 py-1 rounded-lg text-[10px] font-semibold transition
                                ${currentDirective === 'inherit'
                                  ? 'bg-zinc-800 text-zinc-300'
                                  : 'text-zinc-500 hover:text-zinc-300'
                                }
                              `}
                            >
                              Inherit (Role)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetOverride(selectedOverrideUser.id, item.id, 'allow')}
                              className={`
                                px-2.5 py-1 rounded-lg text-[10px] font-semibold transition flex items-center gap-1
                                ${currentDirective === 'allow'
                                  ? 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 font-bold'
                                  : 'text-zinc-500 hover:text-zinc-300'
                                }
                              `}
                            >
                              <Icon name="CheckCircle2" size={9} />
                              Explicit Allow
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetOverride(selectedOverrideUser.id, item.id, 'deny')}
                              className={`
                                px-2.5 py-1 rounded-lg text-[10px] font-semibold transition flex items-center gap-1
                                ${currentDirective === 'deny'
                                  ? 'bg-rose-500/10 border border-rose-500/25 text-rose-450 font-bold'
                                  : 'text-zinc-500 hover:text-zinc-300'
                                }
                              `}
                            >
                              <Icon name="XCircle" size={9} />
                              Explicit Deny
                            </button>
                          </div>
                        </td>

                        <td className="p-3 text-center">
                          {status === 'granted' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[9px] text-emerald-400 font-mono">
                              <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></span>
                              Allowed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-[9px] text-rose-450 font-mono">
                              <span className="w-1 h-1 rounded-full bg-rose-500"></span>
                              {status === 'inherited-deny' ? 'Inherited Denied' : 'Denied'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
