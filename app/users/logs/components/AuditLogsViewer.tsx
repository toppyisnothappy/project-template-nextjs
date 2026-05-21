'use client';

import { useState, useEffect, startTransition } from 'react';
import Icon from '@/app/features/menu/components/Icon';
import { useMenuOS } from '@/app/context/MenuOSContext';

interface AuditLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  category: 'AUTH' | 'DATABASE' | 'SYSTEM' | 'MENU';
  message: string;
  user: string;
  ip: string;
}

interface AuditLogsViewerProps {
  initialLogs: AuditLog[];
  initialTimestamp: string;
}

export default function AuditLogsViewer({ initialLogs, initialTimestamp }: AuditLogsViewerProps) {
  const { activeUser } = useMenuOS();
  const [logs, setLogs] = useState<AuditLog[]>(initialLogs);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<string>('ALL');
  const [category, setCategory] = useState<string>('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState<{ message: string; details?: string } | null>(null);
  const [syncTime, setSyncTime] = useState<string>(() => {
    try {
      return new Date(initialTimestamp).toLocaleTimeString();
    } catch {
      return '';
    }
  });
  const [latency, setLatency] = useState<number>(0);
  const [isMounted, setIsMounted] = useState(false);

  const fetchLogs = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    const start = performance.now();
    try {
      const params = new URLSearchParams();
      if (level !== 'ALL') params.append('level', level);
      if (category !== 'ALL') params.append('category', category);
      if (search.trim() !== '') params.append('search', search);

      const res = await fetch(`/api/logs?${params.toString()}`, {
        headers: {
          'x-user-id': activeUser.id,
        }
      });
      const data = await res.json();

      if (!res.ok) {
        setApiError({
          message: data.message || 'API Firewall Refused Connection',
          details: data.details || 'Structural permission handshake failed on the server router.'
        });
        setLogs([]);
        setLatency(Math.round(performance.now() - start));
        return;
      }
      
      setApiError(null);
      setLogs(data.logs || []);
      setSyncTime(new Date(data.timestamp).toLocaleTimeString());
      setLatency(Math.round(performance.now() - start));
    } catch (err) {
      console.error('Failed to load logs', err);
      setApiError({
        message: 'System Connection Failure',
        details: 'Could not establish connection to the remote log API clusters.'
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isMounted) {
      setIsMounted(true);
      return;
    }
    fetchLogs();
  }, [level, category, activeUser.id]); // Refetch on filter change or user swap


  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLogs();
  };

  const getLevelStyles = (lvl: string) => {
    switch (lvl) {
      case 'INFO':
        return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';
      case 'WARN':
        return 'bg-amber-500/10 border-amber-500/30 text-amber-450';
      case 'ERROR':
        return 'bg-rose-500/10 border-rose-500/30 text-rose-400';
      case 'DEBUG':
        return 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400';
      default:
        return 'bg-zinc-800 border-zinc-700 text-zinc-400';
    }
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'AUTH': return 'Shield';
      case 'DATABASE': return 'Database';
      case 'SYSTEM': return 'Server';
      case 'MENU': return 'FolderTree';
      default: return 'Terminal';
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-slide-in">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Metric 1 */}
        <div className="p-4 rounded-xl glass-card border border-zinc-850 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold font-mono">Synced Logs</div>
            <div className="text-xl font-extrabold text-zinc-100 mt-1 font-mono">{logs.length}</div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-450">
            <Icon name="Activity" size={16} />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-4 rounded-xl glass-card border border-zinc-850 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold font-mono">Sync Latency</div>
            <div className="text-xl font-extrabold text-zinc-100 mt-1 font-mono">{latency} ms</div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Icon name="Cpu" size={16} />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="p-4 rounded-xl glass-card border border-zinc-850 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold font-mono">Last Synchronized</div>
            <div className="text-xl font-extrabold text-zinc-100 mt-1 font-mono">{syncTime || '--:--:--'}</div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-zinc-850 border border-zinc-800 flex items-center justify-center text-zinc-400">
            <Icon name="Clock" size={16} />
          </div>
        </div>
      </div>

      {/* Control Panel: Filters & Search */}
      <div className="p-4 rounded-xl glass-panel border border-zinc-850 flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Level Filter Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-zinc-500 uppercase font-bold font-mono">Level</span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs px-3 py-1.5 rounded-lg outline-none cursor-pointer focus:border-emerald-500/50"
            >
              <option value="ALL">ALL LEVELS</option>
              <option value="INFO">INFO</option>
              <option value="WARN">WARN</option>
              <option value="ERROR">ERROR</option>
              <option value="DEBUG">DEBUG</option>
            </select>
          </div>

          {/* Category Filter Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-zinc-500 uppercase font-bold font-mono">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs px-3 py-1.5 rounded-lg outline-none cursor-pointer focus:border-emerald-500/50"
            >
              <option value="ALL">ALL CATEGORIES</option>
              <option value="AUTH">AUTH</option>
              <option value="DATABASE">DATABASE</option>
              <option value="SYSTEM">SYSTEM</option>
              <option value="MENU">MENU</option>
            </select>
          </div>
        </div>

        {/* Search & Actions */}
        <div className="flex flex-1 md:flex-initial items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="flex-1 md:flex-initial flex items-center relative">
            <input
              type="text"
              placeholder="Search server-side messages, users, IPs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full md:w-64 bg-zinc-900/80 border border-zinc-800 text-zinc-300 text-xs pl-8 pr-3 py-1.5 rounded-lg outline-none focus:border-emerald-500/50 placeholder-zinc-600 font-sans"
            />
            <Icon name="Search" className="absolute left-2.5 text-zinc-650" size={13} />
          </form>

          {/* Reload Trigger Button */}
          <button
            onClick={() => fetchLogs(true)}
            disabled={refreshing}
            className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-all hover:border-zinc-700 disabled:opacity-50 flex items-center justify-center cursor-pointer shadow-sm relative group"
            title="Reload server logs"
          >
            <Icon
              name="RefreshCw"
              size={13}
              className={`${refreshing ? 'animate-spin text-emerald-450' : 'group-hover:rotate-45 transition-transform duration-300'}`}
            />
          </button>
        </div>
      </div>

      {/* Main Console Table */}
      <div className="rounded-xl glass-panel border border-zinc-850 overflow-hidden shadow-lg">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3">
            <Icon name="RefreshCw" className="animate-spin text-emerald-500" size={24} />
            <span className="text-xs font-mono text-zinc-550">Retrieving secure logs from API cluster...</span>
          </div>
        ) : apiError ? (
          <div className="p-16 flex flex-col items-center justify-center gap-4 text-center select-none animate-slide-in">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-450 shadow-lg relative">
              <span className="absolute inset-0 rounded-2xl bg-rose-500/5 blur-md animate-pulse"></span>
              <Icon name="ShieldAlert" size={26} className="relative z-10 animate-bounce" />
            </div>
            <div className="max-w-md">
              <h4 className="text-sm font-extrabold text-rose-400 font-mono tracking-tight">{apiError.message}</h4>
              {apiError.details && (
                <p className="text-[11px] text-zinc-500 mt-2 font-mono leading-relaxed bg-zinc-950/45 p-3 rounded-lg border border-zinc-900 text-left whitespace-pre-wrap select-all">
                  {apiError.details}
                </p>
              )}
            </div>
            <div className="text-[10px] text-zinc-550 italic font-sans mt-1">
              API Gatekeeper returned HTTP status code 403 (FORBIDDEN).
            </div>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-16 flex flex-col items-center justify-center gap-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-center text-zinc-600 shadow-inner">
              <Icon name="Inbox" size={20} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-zinc-300">No Server Logs Found</h4>
              <p className="text-[10px] text-zinc-500 max-w-xs mt-1 leading-normal font-sans">
                Try widening your search terms or adjusting the filters above to retrieve older records from backend.
              </p>
            </div>
            <button
              onClick={() => {
                setLevel('ALL');
                setCategory('ALL');
                setSearch('');
              }}
              className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 text-xs font-semibold rounded-lg transition"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="border-b border-zinc-850 text-zinc-500 font-bold bg-zinc-950/20 select-none">
                  <th className="p-3.5 pl-4 w-28">Timestamp</th>
                  <th className="p-3.5 w-24">Level</th>
                  <th className="p-3.5 w-28">Category</th>
                  <th className="p-3.5">Message</th>
                  <th className="p-3.5 w-36">Author</th>
                  <th className="p-3.5 pr-4 w-32">Client IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-950/20 transition-colors duration-150">
                    <td className="p-3.5 pl-4 text-zinc-550 select-none">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="p-3.5">
                      <span className={`inline-flex px-1.5 py-0.5 rounded border text-[9px] font-extrabold ${getLevelStyles(log.level)}`}>
                        {log.level}
                      </span>
                    </td>
                    <td className="p-3.5 text-zinc-400">
                      <span className="flex items-center gap-1.5 text-zinc-350">
                        <Icon name={getCategoryIcon(log.category)} size={11} className="text-zinc-500" />
                        {log.category}
                      </span>
                    </td>
                    <td className="p-3.5 text-zinc-200 select-all font-sans text-xs leading-normal">
                      {log.message}
                    </td>
                    <td className="p-3.5 text-zinc-400">
                      <span className="flex items-center gap-1.5 font-sans">
                        <span className="w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[9px] text-zinc-300 font-bold font-mono">
                          {log.user.substring(0, 2).toUpperCase()}
                        </span>
                        {log.user}
                      </span>
                    </td>
                    <td className="p-3.5 pr-4 text-zinc-500 text-[10px]">
                      {log.ip}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
