import MenuRouteGate from '@/app/features/menu/components/MenuRouteGate';
import AuditLogsViewer from './components/AuditLogsViewer';
import { getLogs } from '@/app/api/logs/service';

interface PageProps {
  searchParams: Promise<{
    level?: string;
    category?: string;
    search?: string;
  }>;
}

export default async function UserAuditLogsPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  
  // Fetch logs directly on the server!
  const { logs, timestamp } = getLogs(
    resolvedParams.level,
    resolvedParams.category,
    resolvedParams.search
  );

  return (
    <MenuRouteGate itemId={4}>
      <AuditLogsViewer 
        initialLogs={logs} 
        initialTimestamp={timestamp} 
      />
    </MenuRouteGate>
  );
}
