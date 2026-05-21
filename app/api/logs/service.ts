import { getDB } from '../db/db';

export interface AuditLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  category: 'AUTH' | 'DATABASE' | 'SYSTEM' | 'MENU';
  message: string;
  user: string;
  ip: string;
}

export function getLogs(level?: string | null, category?: string | null, search?: string | null) {
  const db = getDB();

  // Generate and insert a simulated live background event to keep interface alive
  generateAndInsertLiveLog(db);

  let queryStr = 'SELECT id, timestamp, level, category, message, user, ip FROM audit_logs WHERE 1=1';
  const params: any[] = [];

  if (level && level !== 'ALL') {
    queryStr += ' AND level = ?';
    params.push(level);
  }

  if (category && category !== 'ALL') {
    queryStr += ' AND category = ?';
    params.push(category);
  }

  if (search) {
    queryStr += ' AND (message LIKE ? OR user LIKE ? OR ip LIKE ? OR level LIKE ? OR category LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term, term, term);
  }

  // Retrieve matching logs sorted by datetime descending
  queryStr += ' ORDER BY datetime(timestamp) DESC LIMIT 100';

  const rows = db.prepare(queryStr).all(...params) as any[];

  return {
    logs: rows.map(row => ({
      id: row.id,
      timestamp: row.timestamp,
      level: row.level,
      category: row.category,
      message: row.message,
      user: row.user,
      ip: row.ip
    })),
    timestamp: new Date().toISOString()
  };
}

function generateAndInsertLiveLog(db: any) {
  // 35% probability of creating active server telemetry to simulate cluster behavior
  if (Math.random() > 0.35) return;

  const dynamicMsgs = [
    { level: 'INFO', category: 'SYSTEM', message: 'Telemetry packet streamed back to cluster successfully.', user: 'system', ip: '10.0.4.12' },
    { level: 'INFO', category: 'MENU', message: 'LRU Cache invalidated for category sub-headers.', user: 'jane.d@system.local', ip: '10.0.4.13' },
    { level: 'DEBUG', category: 'DATABASE', message: 'GC swept 28 dead TCP socket connections in pool.', user: 'system', ip: '127.0.0.1' },
    { level: 'WARN', category: 'AUTH', message: 'User session nearing expiry limits (renew in 5m).', user: 'toppy@system.local', ip: '10.0.4.12' },
  ] as const;

  const template = dynamicMsgs[Math.floor(Math.random() * dynamicMsgs.length)];
  const now = new Date();
  
  db.prepare(`
    INSERT INTO audit_logs (id, timestamp, level, category, message, user, ip)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    `log-live-${now.getTime()}`,
    now.toISOString(),
    template.level,
    template.category,
    template.message,
    template.user,
    template.ip
  );
}

// Log new security, database, or registry adjustments into SQLite
export function logAction(
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG',
  category: 'AUTH' | 'DATABASE' | 'SYSTEM' | 'MENU',
  message: string,
  user: string,
  ip: string = '127.0.0.1'
) {
  try {
    const db = getDB();
    const now = new Date();
    db.prepare(`
      INSERT INTO audit_logs (id, timestamp, level, category, message, user, ip)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      `log-act-${now.getTime()}-${Math.floor(Math.random() * 1000)}`,
      now.toISOString(),
      level,
      category,
      message,
      user,
      ip
    );
  } catch (err) {
    console.error('Failed to write action log:', err);
  }
}
