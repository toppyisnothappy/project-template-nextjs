'use client';

import { useState, useEffect } from 'react';
import { MenuItem } from '../types';
import Icon from './Icon';
import { User, Group, GroupPermissions, UserOverrides } from '../../permissions/types';
import { evaluateMenuAccess } from '../../permissions/data';

interface PageSimulatorProps {
  activeItem: MenuItem;
  flatItems: MenuItem[];
  
  // Permissions Props
  activeUser: User;
  groups: Group[];
  groupPermissions: GroupPermissions;
  userOverrides: UserOverrides;
  onUpdateGroupPermissions: (perms: GroupPermissions) => void;
  onUpdateUserOverrides: (overrides: UserOverrides) => void;
  children?: React.ReactNode;
}

export default function PageSimulator({
  activeItem,
  flatItems,
  activeUser,
  groups,
  groupPermissions,
  userOverrides,
  onUpdateGroupPermissions,
  onUpdateUserOverrides,
  children,
}: PageSimulatorProps) {
  // Database mock state for database tab
  const [dbConnections, setDbConnections] = useState(24);
  const [cpuUsage, setCpuUsage] = useState(12);

  // Live simulation effects
  useEffect(() => {
    const interval = setInterval(() => {
      setDbConnections(prev => Math.min(100, Math.max(5, prev + Math.floor(Math.random() * 5) - 2)));
      setCpuUsage(prev => Math.min(99, Math.max(3, prev + Math.floor(Math.random() * 7) - 3)));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Logs state for Route Simulator logs window
  const [simulatorLogs, setSimulatorLogs] = useState<any[]>([]);
  const [logsError, setLogsError] = useState<string | null>(null);
  const [isFetchingLogs, setIsFetchingLogs] = useState(false);

  // Background tasks mock running states
  const [runningTasks, setRunningTasks] = useState<Record<string, boolean>>({
    'menu-adjacency-index-job': true,
    'auth-sync-daemon': false,
    'session-pruner': true,
    'audit-log-archiver': true,
  });
  const [taskLoading, setTaskLoading] = useState<Record<string, boolean>>({});

  const handleToggleTask = (taskKey: string) => {
    setTaskLoading(prev => ({ ...prev, [taskKey]: true }));
    setTimeout(() => {
      setRunningTasks(prev => ({ ...prev, [taskKey]: !prev[taskKey] }));
      setTaskLoading(prev => ({ ...prev, [taskKey]: false }));
    }, 800);
  };

  const fetchSimulatorLogs = async () => {
    setIsFetchingLogs(true);
    setLogsError(null);
    try {
      const response = await fetch('/api/logs?limit=4', {
        headers: {
          'x-user-id': activeUser.id,
          'Authorization': `Bearer ${activeUser.id}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setSimulatorLogs(data.logs || []);
      } else {
        setLogsError(data.message || 'Failed to fetch logs.');
      }
    } catch (err) {
      setLogsError('Network failure fetching security logs.');
    } finally {
      setIsFetchingLogs(false);
    }
  };

  useEffect(() => {
    if (activeItem.id === 10) {
      fetchSimulatorLogs();
    }
  }, [activeItem.id, activeUser]);

  // Compute Breadcrumbs by traversing parents (Adjacency List traversal)
  const getBreadcrumbs = (): MenuItem[] => {
    const crumbs: MenuItem[] = [];
    let current: MenuItem | undefined = activeItem;

    while (current) {
      crumbs.push(current);
      current = current.parentId !== undefined
        ? flatItems.find(p => p.id === current!.parentId)
        : undefined;
    }

    return crumbs.reverse();
  };

  const breadcrumbs = getBreadcrumbs();

  // Evaluate permission for active item
  const accessStatus = evaluateMenuAccess(
    activeItem.id,
    activeUser,
    groups,
    groupPermissions,
    userOverrides,
    flatItems
  );

  const isGranted = accessStatus === 'granted';

  // 1. Handlers for Quick-Granting Permission
  const handleQuickGrantGroupAccess = () => {
    if (activeUser.groupIds.length === 0) return;
    
    // Add to the user's first group
    const primaryGroupId = activeUser.groupIds[0];
    const allowed = groupPermissions[primaryGroupId] || [];
    if (!allowed.includes(activeItem.id)) {
      onUpdateGroupPermissions({
        ...groupPermissions,
        [primaryGroupId]: [...allowed, activeItem.id],
      });
    }
  };

  const handleQuickGrantUserOverride = () => {
    const userMap = userOverrides[activeUser.id] || {};
    onUpdateUserOverrides({
      ...userOverrides,
      [activeUser.id]: {
        ...userMap,
        [activeItem.id]: 'allow',
      },
    });
  };

  // Render specific mock screen layouts based on active item ID
  const renderSimulatedContent = () => {
    switch (activeItem.id) {
      case 1:
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-slide-in">
            {/* Stat Card 1 */}
            <div className="p-5 rounded-2xl glass-card border border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Total Users</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <Icon name="Users" size={16} />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-zinc-100">1,482</span>
                <span className="text-[11px] text-emerald-400 font-medium ml-2">+12% this week</span>
              </div>
            </div>

            {/* Stat Card 2 */}
            <div className="p-5 rounded-2xl glass-card border border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Active Sessions</span>
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                  <Icon name="Activity" size={16} />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-zinc-100">412</span>
                <span className="text-[11px] text-zinc-500 ml-2">99.98% uptime SLA</span>
              </div>
            </div>

            {/* Stat Card 3 */}
            <div className="p-5 rounded-2xl glass-card border border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">CPU Cluster</span>
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                  <Icon name="Cpu" size={16} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-zinc-100">{cpuUsage}%</span>
                <span className="text-[11px] text-zinc-500">Average load</span>
              </div>
              {/* Load Bar */}
              <div className="w-full bg-zinc-800 h-1 rounded-full mt-3 overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full transition-all duration-1000" 
                  style={{ width: `${cpuUsage}%` }}
                ></div>
              </div>
            </div>

            {/* Graphic Chart mockup */}
            <div className="md:col-span-3 p-5 rounded-2xl glass-panel border border-zinc-800 flex flex-col gap-4 mt-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-200">Realtime Network Traffic</h3>
                  <p className="text-[10px] text-zinc-500">Inbound vs Outbound data streams</p>
                </div>
                <div className="flex items-center gap-3 text-[10px] font-medium">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Inbound</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-500"></span> Outbound</span>
                </div>
              </div>

              {/* Graphic Chart bar visualizer */}
              <div className="h-32 w-full flex items-end justify-between gap-1.5 pt-4">
                {[45, 60, 52, 70, 85, 40, 65, 80, 95, 75, 50, 60, 78, 62, 88].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div className="w-full flex gap-0.5 h-full items-end">
                      <div className="w-1/2 bg-emerald-500/30 hover:bg-emerald-400 rounded-t-sm transition-all" style={{ height: `${h}%` }}></div>
                      <div className="w-1/2 bg-indigo-500/30 hover:bg-indigo-400 rounded-t-sm transition-all" style={{ height: `${h * 0.7}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="rounded-2xl glass-panel border border-zinc-800 overflow-hidden animate-slide-in">
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/40">
              <span className="text-xs font-semibold text-zinc-300">Registered Accounts</span>
              <button className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold flex items-center gap-1 transition">
                <Icon name="Plus" size={13} /> Add User
              </button>
            </div>
            
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500 font-semibold bg-zinc-950/20">
                  <th className="p-4">User</th>
                  <th className="p-4">Role Designation</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody className="text-zinc-300 divide-y divide-zinc-800/50">
                <tr>
                  <td className="p-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-[10px] font-bold">
                      TA
                    </div>
                    <div>
                      <div className="font-semibold text-zinc-200">Toppy Admin</div>
                      <div className="text-[10px] text-zinc-500 font-mono">toppy@system.local</div>
                    </div>
                  </td>
                  <td className="p-4">Super Administrator</td>
                  <td className="p-4">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-400 font-mono">
                      Active
                    </span>
                  </td>
                  <td className="p-4 text-zinc-500 hover:text-zinc-100 cursor-pointer">
                    <Icon name="MoreHorizontal" size={14} />
                  </td>
                </tr>
                <tr>
                  <td className="p-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 text-[10px] font-bold">
                      JD
                    </div>
                    <div>
                      <div className="font-semibold text-zinc-200">Jane Developer</div>
                      <div className="text-[10px] text-zinc-500 font-mono">jane.d@system.local</div>
                    </div>
                  </td>
                  <td className="p-4">Lead Developer</td>
                  <td className="p-4">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-400 font-mono">
                      Active
                    </span>
                  </td>
                  <td className="p-4 text-zinc-500 hover:text-zinc-100 cursor-pointer">
                    <Icon name="MoreHorizontal" size={14} />
                  </td>
                </tr>
                <tr>
                  <td className="p-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 text-[10px] font-bold">
                      BM
                    </div>
                    <div>
                      <div className="font-semibold text-zinc-200">Bob Moderator</div>
                      <div className="text-[10px] text-zinc-500 font-mono">bob@system.local</div>
                    </div>
                  </td>
                  <td className="p-4">Guest View Only</td>
                  <td className="p-4">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-500 font-mono">
                      Suspended
                    </span>
                  </td>
                  <td className="p-4 text-zinc-500 hover:text-zinc-100 cursor-pointer">
                    <Icon name="MoreHorizontal" size={14} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        );

      case 4:
        return (
          <div className="p-5 rounded-2xl glass-panel border border-zinc-800 font-mono text-[11px] text-zinc-400 h-64 overflow-y-auto flex flex-col gap-1.5 animate-slide-in">
            <div><span className="text-zinc-600">[20:01:05]</span> <span className="text-emerald-400">INFO</span> User 'toppy' initialized MenuOS session.</div>
            <div><span className="text-zinc-600">[20:02:12]</span> <span className="text-indigo-400">WARN</span> Slow SQL execution caught on query ID: 4128.</div>
            <div><span className="text-zinc-600">[20:04:19]</span> <span className="text-emerald-400">INFO</span> Hierarchy tree successfully updated by user.</div>
            <div><span className="text-zinc-600">[20:07:33]</span> <span className="text-rose-400">ERROR</span> Failed database ping on secondary instance - auto failover.</div>
            <div><span className="text-zinc-600">[20:08:49]</span> <span className="text-emerald-400">INFO</span> Relational Adjacency List model loaded successfully.</div>
            <div><span className="text-zinc-600">[20:09:12]</span> <span className="text-emerald-400">INFO</span> Dynamic Page Simulator matching node ID: '{activeItem.id}'.</div>
          </div>
        );

      case 6:
        return (
          <div className="p-5 rounded-2xl glass-panel border border-zinc-800 max-w-xl flex flex-col gap-4 animate-slide-in">
            <h3 className="text-xs font-semibold text-zinc-200">Global Settings</h3>
            <div className="flex items-center justify-between py-2 border-b border-zinc-800/50">
              <div>
                <div className="text-xs text-zinc-300">Enable Client-side Caching</div>
                <div className="text-[10px] text-zinc-500">Accelerate repeated transitions using LRU state cache</div>
              </div>
              <input type="checkbox" defaultChecked className="w-9 h-5 rounded-full bg-emerald-500 cursor-pointer" />
            </div>
            <div className="flex items-center justify-between py-2 border-b border-zinc-800/50">
              <div>
                <div className="text-xs text-zinc-300">Detailed Telemetry</div>
                <div className="text-[10px] text-zinc-500">Stream rendering metrics back to cluster collector</div>
              </div>
              <input type="checkbox" className="w-9 h-5 rounded-full bg-zinc-800 cursor-pointer" />
            </div>
            <button className="px-4 py-2 bg-emerald-500 text-zinc-950 font-semibold text-xs rounded-xl hover:bg-emerald-400 transition w-fit">
              Save Configuration
            </button>
          </div>
        );

      case 8:
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-slide-in">
            <div className="md:col-span-2 p-5 rounded-2xl glass-panel border border-zinc-800 flex flex-col gap-3">
              <h3 className="text-xs font-semibold text-zinc-200 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                Active Database Connections
              </h3>
              <div className="text-3xl font-mono font-bold text-zinc-100 mt-2">{dbConnections}</div>
              <p className="text-[10px] text-zinc-500">Direct TCP connections open under PostgreSQL pooler.</p>
              
              <div className="flex items-end gap-1 h-12 mt-4">
                {Array.from({ length: 20 }).map((_, i) => {
                  const h = Math.floor(Math.sin((i + dbConnections) * 0.5) * 20) + 40;
                  return (
                    <div 
                      key={i} 
                      className="flex-1 bg-emerald-500/25 rounded-t-sm transition-all"
                      style={{ height: `${h}%` }}
                    ></div>
                  );
                })}
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-card border border-zinc-800 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-semibold text-zinc-200">Cluster Status</h3>
                <div className="text-[10px] text-emerald-400 font-mono mt-1">PRIMARY ALIVE</div>
              </div>
              <div className="mt-4 flex flex-col gap-2 text-[11px] text-zinc-400">
                <div className="flex justify-between"><span>Region:</span> <span className="font-mono text-zinc-300">us-east-1</span></div>
                <div className="flex justify-between"><span>Lag Time:</span> <span className="font-mono text-zinc-300">0.42 ms</span></div>
                <div className="flex justify-between"><span>Storage:</span> <span className="font-mono text-zinc-300">42.8 GB</span></div>
              </div>
            </div>
          </div>
        );

      case 9:
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-slide-in">
            {/* Server Rack Node 1 */}
            <div className="p-5 rounded-2xl glass-panel border border-zinc-800 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-200">Infra Node 01</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[9px] text-emerald-400 font-mono">ONLINE</span>
              </div>
              <div className="flex items-center gap-1.5 py-3 border-y border-zinc-800/50">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 glow-primary animate-pulse"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 glow-primary"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 glow-primary"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-800"></div>
                <span className="text-[10px] text-zinc-500 ml-auto font-mono">IP: 10.0.4.12</span>
              </div>
              <div className="flex items-center gap-2">
                <button className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium transition">Reboot</button>
                <button className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium transition">Shell SSH</button>
              </div>
            </div>

            {/* Server Rack Node 2 */}
            <div className="p-5 rounded-2xl glass-panel border border-zinc-800 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-200">Infra Node 02</span>
                <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[9px] text-indigo-400 font-mono">STANDBY</span>
              </div>
              <div className="flex items-center gap-1.5 py-3 border-y border-zinc-800/50">
                <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 glow-primary"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-800"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-800"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-800"></div>
                <span className="text-[10px] text-zinc-500 ml-auto font-mono">IP: 10.0.4.13</span>
              </div>
              <div className="flex items-center gap-2">
                <button className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium transition">Reboot</button>
                <button className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium transition">Activate</button>
              </div>
            </div>
          </div>
        );

      case 10:
        return (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 animate-slide-in">
            {/* Left section: Route Matrix & Simulation Controls */}
            <div className="xl:col-span-2 flex flex-col gap-6">
              <div className="p-5 rounded-2xl glass-panel border border-zinc-800/80 bg-zinc-950/40">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-200">Interactive Route Clearance Matrix</h3>
                    <p className="text-[10px] text-zinc-500">Real-time gate inspection status for active user: <span className="text-emerald-400 font-semibold">{activeUser.name}</span></p>
                  </div>
                  <div className="text-[9px] px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded font-mono uppercase tracking-wider">
                    Dynamic Evaluator
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs select-none">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-500 font-semibold bg-zinc-950/20">
                        <th className="p-3">Route Label</th>
                        <th className="p-3">URI Path</th>
                        <th className="p-3">Clearance Status</th>
                        <th className="p-3 text-right">Simulation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/40 text-zinc-300">
                      {flatItems.filter(item => item.path).map(item => {
                        const routeAccess = evaluateMenuAccess(item.id, activeUser, groups, groupPermissions, userOverrides, flatItems);
                        const isRouteGranted = routeAccess === 'granted';

                        return (
                          <tr key={item.id} className="hover:bg-zinc-900/20 transition-colors">
                            <td className="p-3 font-semibold flex items-center gap-2 text-zinc-200">
                              <Icon name={item.icon || 'HelpCircle'} size={14} className={isRouteGranted ? 'text-emerald-400' : 'text-rose-450'} />
                              {item.label}
                            </td>
                            <td className="p-3 font-mono text-[10.5px] text-zinc-500">{item.path}</td>
                            <td className="p-3">
                              {isRouteGranted ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[9px] text-emerald-400 font-mono">
                                  ● Granted
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-[9px] text-rose-450 font-mono">
                                  ■ Locked
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  if (typeof window !== 'undefined' && (window as any).__handleSelectItem) {
                                    (window as any).__handleSelectItem(item.id);
                                  }
                                }}
                                className={`px-2 py-1 rounded text-[10px] font-bold transition-all duration-150 active:scale-95 cursor-pointer ${
                                  isRouteGranted
                                    ? 'bg-emerald-500/10 hover:bg-emerald-500 text-emerald-450 hover:text-zinc-950 border border-emerald-500/20 hover:border-transparent'
                                    : 'bg-rose-500/5 hover:bg-rose-500/20 text-rose-450 border border-rose-500/10'
                                }`}
                              >
                                {isRouteGranted ? 'Run' : 'Audit'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Dynamic Logs Terminal Block */}
              <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-950/80 shadow-md">
                <div className="flex items-center justify-between mb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse glow-primary"></span>
                    <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider font-mono">Security Logs Audit Stream</h3>
                  </div>
                  <button
                    type="button"
                    onClick={fetchSimulatorLogs}
                    disabled={isFetchingLogs}
                    className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-all hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
                  >
                    <Icon name="RefreshCw" size={12} className={isFetchingLogs ? 'animate-spin' : ''} />
                  </button>
                </div>

                {logsError ? (
                  <div className="p-4 rounded-xl border border-rose-500/25 bg-rose-500/5 flex flex-col gap-1.5 animate-slide-in">
                    <div className="flex items-center gap-2 text-rose-450 text-xs font-semibold">
                      <Icon name="ShieldAlert" size={14} />
                      API Firewall Blocked Request (403 Forbidden)
                    </div>
                    <p className="text-[10px] text-zinc-500 leading-relaxed font-mono">
                      {logsError}
                    </p>
                  </div>
                ) : simulatorLogs.length > 0 ? (
                  <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-850/80 font-mono text-[10.5px] text-zinc-400 flex flex-col gap-2 overflow-y-auto h-36">
                    {simulatorLogs.map((log) => (
                      <div key={log.id} className="flex gap-2 items-start py-0.5 hover:bg-zinc-900/40 transition">
                        <span className="text-zinc-600 flex-shrink-0">[{log.timestamp.slice(11, 19)}]</span>
                        <span className={`flex-shrink-0 px-1 py-0.25 rounded text-[8px] font-extrabold tracking-wider ${
                          log.level === 'ERROR' ? 'bg-rose-500/15 text-rose-450 border border-rose-500/25' :
                          log.level === 'WARN' ? 'bg-amber-500/15 text-amber-450 border border-amber-500/25' :
                          'bg-emerald-500/15 text-emerald-450 border border-emerald-500/25'
                        }`}>
                          {log.level}
                        </span>
                        <span className="text-zinc-500 font-bold flex-shrink-0 font-sans text-[9px] uppercase tracking-wider">{log.category}:</span>
                        <span className="text-zinc-300 break-all">{log.message}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-zinc-605 text-xs font-mono">
                    No log records parsed. Click refresh or swap user.
                  </div>
                )}
              </div>
            </div>

            {/* Right section: Firewall sandbox metadata */}
            <div className="flex flex-col gap-6">
              <div className="p-5 rounded-2xl glass-card border border-zinc-800 flex flex-col gap-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <Icon name="Shield" size={20} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-zinc-200">Active Sandbox Parameters</h3>
                  <p className="text-[10px] text-zinc-500 mt-1">Simulated Session metadata evaluated by route security checks.</p>
                </div>

                <div className="flex flex-col gap-2.5 text-[11px] text-zinc-400 font-mono mt-2 select-none">
                  <div className="flex justify-between py-1.5 border-b border-zinc-800/40">
                    <span>Identity:</span>
                    <span className="text-zinc-200 font-sans font-semibold">{activeUser.name}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-800/40">
                    <span>Email address:</span>
                    <span className="text-zinc-400">{activeUser.email}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-800/40">
                    <span>Role Group:</span>
                    <span className="text-emerald-400 font-semibold">{activeUser.groupIds.join(', ') || 'None'}</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span>User Overrides:</span>
                    <span className="text-zinc-200">
                      {Object.keys(userOverrides[activeUser.id] || {}).length} rules
                    </span>
                  </div>
                </div>

                <div className="p-3.5 bg-zinc-900/60 border border-zinc-850 rounded-xl text-[10.5px] text-zinc-500 leading-relaxed">
                  💡 <strong>Tip:</strong> Toggle different simulated users in the bottom of the sidebar to watch this route matrix update instantly under dynamic rule evaluations.
                </div>
              </div>
            </div>
          </div>
        );

      case 11:
        return (
          <div className="max-w-3xl p-5 rounded-2xl glass-panel border border-zinc-800 bg-zinc-950/40 flex flex-col gap-5 animate-slide-in">
            <div>
              <h3 className="text-sm font-bold text-zinc-200">Background Cluster Processes</h3>
              <p className="text-[10px] text-zinc-500">Monitor and trigger dynamic server-side background worker daemons.</p>
            </div>

            <div className="flex flex-col gap-3.5">
              {[
                { key: 'menu-adjacency-index-job', name: 'Menu Adjacency List Reindexer', desc: 'Recalculates structural parent-child indices across all database tables.', speed: '2.4s', icon: 'Network' },
                { key: 'auth-sync-daemon', name: 'Identity OAuth Session Sync Daemon', desc: 'Syncs simulated active session headers with the local SQLite data caches.', speed: '12s', icon: 'RefreshCw' },
                { key: 'session-pruner', name: 'Stale Security Session Pruner', desc: 'Garbage collects expired guest credentials and override permissions.', speed: '1m', icon: 'Trash2' },
                { key: 'audit-log-archiver', name: 'System Audit Log Compressor', desc: 'Compresses log entries exceeding the security stream retention limits.', speed: '15m', icon: 'Archive' },
              ].map((task) => {
                const isRunning = runningTasks[task.key];
                const isLoading = taskLoading[task.key];

                return (
                  <div key={task.key} className="p-4 rounded-xl border border-zinc-850 bg-zinc-900/30 flex items-center justify-between gap-4 select-none hover:bg-zinc-900/50 transition">
                    <div className="flex items-start gap-3.5">
                      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center flex-shrink-0 transition ${
                        isRunning 
                          ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400' 
                          : 'bg-zinc-800/40 border-zinc-800/80 text-zinc-550'
                      }`}>
                        <Icon name={task.icon} size={16} className={isRunning && !isLoading ? 'animate-pulse' : ''} />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-zinc-200 flex items-center gap-2">
                          {task.name}
                          <span className={`text-[8px] font-mono px-1 py-0.25 rounded font-extrabold uppercase ${
                            isRunning 
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 animate-pulse' 
                              : 'bg-zinc-800 text-zinc-500 border border-zinc-750'
                          }`}>
                            {isRunning ? 'Running' : 'Paused'}
                          </span>
                        </span>
                        <span className="text-[10px] text-zinc-550 leading-normal max-w-md">{task.desc}</span>
                        <span className="text-[9px] text-zinc-600 font-mono font-semibold">Scheduled interval: {task.speed}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleToggleTask(task.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95 ${
                        isRunning
                          ? 'bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-350 hover:text-zinc-200'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 glow-primary-hover shadow-sm'
                      }`}
                    >
                      {isLoading ? (
                        <>
                          <Icon name="RefreshCw" size={11} className="animate-spin" />
                          Wait...
                        </>
                      ) : isRunning ? (
                        <>
                          <Icon name="Pause" size={11} />
                          Pause
                        </>
                      ) : (
                        <>
                          <Icon name="Play" size={11} />
                          Start
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );

      default:
        // Beautiful fallback placeholder for any new dynamic custom menu node
        return (
          <div className="p-6 rounded-2xl glass-panel border border-zinc-800 max-w-xl animate-slide-in">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
              <Icon name={activeItem.icon || 'HelpCircle'} size={24} />
            </div>
            <h3 className="text-sm font-semibold text-zinc-200">Dynamic Menu Route</h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              This page represents the simulated route destination: <strong className="font-mono text-emerald-400">{activeItem.path || 'None'}</strong>.
            </p>
            <div className="mt-4 p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/60 text-[11px] text-zinc-500 leading-relaxed font-mono">
              <div>Node ID: {activeItem.id}</div>
              <div>Display Label: {activeItem.label}</div>
              <div>Depth Level: {breadcrumbs.length}</div>
              <div>Order Priority: {activeItem.sort_order}</div>
            </div>
          </div>
        );
    }
  };

  // Render high-fidelity, interactive Access Denied shield state
  const renderAccessDenied = () => {
    const isInherited = accessStatus === 'inherited-deny';
    const userMap = userOverrides[activeUser.id] || {};
    const hasDirectDeny = userMap[activeItem.id] === 'deny';

    return (
      <div className="flex items-center justify-center py-10 px-4 animate-slide-in">
        <div className="max-w-md w-full rounded-2xl border border-rose-500/20 bg-zinc-950/60 p-6 flex flex-col items-center text-center shadow-lg relative overflow-hidden">
          {/* Neon warning backdrop glow */}
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-40 h-40 bg-rose-500/10 rounded-full blur-3xl pointer-events-none"></div>

          {/* Glowing rose icon shield */}
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-5 glow-primary relative z-10">
            <Icon name="ShieldAlert" size={32} className="animate-pulse" />
          </div>

          <h3 className="text-md font-bold text-zinc-200 relative z-10">Access Denied: Restricted Node</h3>
          
          {/* Access Resolution Description */}
          <div className="mt-3 text-xs text-zinc-400 leading-relaxed max-w-sm">
            {isInherited ? (
              <p>
                Navigation hierarchy blocked. A parent node of <span className="font-semibold text-zinc-200">"{activeItem.label}"</span> is restricted for session user <span className="font-semibold text-emerald-400">{activeUser.name}</span>.
              </p>
            ) : hasDirectDeny ? (
              <p>
                Access rejected. A direct user override rule of <span className="text-rose-400 font-semibold font-mono">Explicit Deny</span> has been applied to account <span className="font-semibold text-zinc-200">{activeUser.name}</span> for this node.
              </p>
            ) : (
              <p>
                Permission missing. The assigned roles of <span className="font-semibold text-zinc-200">{activeUser.name}</span> do not possess access credentials for route <span className="font-mono text-emerald-400">{activeItem.path || 'container'}</span>.
              </p>
            )}
          </div>

          {/* Inspection Metadata box */}
          <div className="w-full mt-5 p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-850/80 text-[10.5px] text-zinc-500 font-mono text-left leading-normal flex flex-col gap-1 select-none">
            <div className="flex justify-between"><span>Target Node:</span> <span className="text-zinc-350">{activeItem.label} (ID: {activeItem.id})</span></div>
            <div className="flex justify-between"><span>Session User:</span> <span className="text-zinc-350">{activeUser.name} ({activeUser.email})</span></div>
            <div className="flex justify-between"><span>Resolution Code:</span> <span className="text-rose-400 font-semibold uppercase">{accessStatus}</span></div>
          </div>

          {/* Quick-grant Action buttons (fully interactive overrides!) */}
          {!isInherited && (
            <div className="w-full mt-6 flex flex-col gap-2 relative z-10">
              <button
                type="button"
                onClick={handleQuickGrantUserOverride}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 transition glow-primary-hover shadow-sm"
              >
                <Icon name="Zap" size={13} />
                Quick Bypass: Inject User Allow Override
              </button>
              
              {activeUser.groupIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleQuickGrantGroupAccess}
                  className="w-full py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-350 hover:text-zinc-250 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Icon name="Unlock" size={13} />
                  Authorize Role: Grant Group Access
                </button>
              )}
            </div>
          )}

          {isInherited && (
            <div className="w-full mt-6 text-[10px] text-zinc-650 italic">
              * Resolving this lockout requires granting access to the parent category first.
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col p-6 min-w-0">
      {/* Route Header with Breadcrumbs */}
      <header className="mb-6 pb-5 border-b border-zinc-800/50 flex flex-col gap-2">
        {/* Traversed Adjacency-List Breadcrumbs */}
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 select-none">
          <span className="hover:text-zinc-300 cursor-pointer">Home</span>
          {breadcrumbs.map((crumb, idx) => {
            const crumbAccess = evaluateMenuAccess(crumb.id, activeUser, groups, groupPermissions, userOverrides, flatItems);
            const isCrumbGranted = crumbAccess === 'granted';

            return (
              <div key={crumb.id} className="flex items-center gap-1.5">
                <Icon name="ChevronRight" size={10} className="text-zinc-600" />
                <span className={`
                  flex items-center gap-1
                  ${idx === breadcrumbs.length - 1 ? 'text-zinc-300 font-semibold' : 'hover:text-zinc-300 cursor-pointer'}
                  ${!isCrumbGranted ? 'text-rose-500/60 line-through' : ''}
                `}>
                  {!isCrumbGranted && <Icon name="Lock" size={9} />}
                  {crumb.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Dynamic Route Info */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${isGranted ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'}`}>
              <Icon name={isGranted ? (activeItem.icon || 'HelpCircle') : 'Lock'} size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-100">{activeItem.label}</h2>
              <span className={`text-[10px] font-mono tracking-wider ${isGranted ? 'text-emerald-400' : 'text-rose-450'}`}>
                {isGranted ? `SIMULATION: ${activeItem.path || 'No Route'}` : 'ROUTE ACCESS BLOCKED'}
              </span>
            </div>
          </div>

          {/* Access Grant indicator badge in top toolbar */}
          <div>
            {isGranted ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-400 font-semibold font-mono shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse glow-primary"></span>
                Authorized Session
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-[10px] text-rose-400 font-semibold font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 glow-primary"></span>
                Restricted access
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Simulated Context */}
      <main className="flex-1 min-h-0">
        {isGranted ? (children || renderSimulatedContent()) : renderAccessDenied()}
      </main>
    </div>
  );
}
