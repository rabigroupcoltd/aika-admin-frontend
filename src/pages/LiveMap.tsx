import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Search, MapPinned } from 'lucide-react';
import { LiveDriverMap } from '@/components/LiveDriverMap';
import { Button, Card, ErrorState, Input, PageHeader, Select, cn } from '@/components/ui';
import { humanise } from '@/lib/format';
import { useGetLiveDriversManager } from '@/modules/admin/adminController';
import type { LiveDriver, LiveDriverStatus } from '@/modules/admin/type';
import {
  useFallbackInterval,
  useRealtimeEvent,
  useRealtimeStatus,
  type AdminDriverLocation,
} from '@/realtime/RealtimeProvider';

const STALE_MS = 5 * 60 * 1000;

const STATUS: Record<LiveDriverStatus, { label: string; color: string; chip: string }> = {
  AVAILABLE: { label: 'Available', color: '#16a34a', chip: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  BUSY: { label: 'On a trip', color: '#d97706', chip: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  RESTRICTED: { label: 'Restricted', color: '#dc2626', chip: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  DISCONNECTED: { label: 'Disconnected', color: '#6b7280', chip: 'bg-aiko-dark-100 text-aiko-dark-600 dark:bg-aiko-dark-800 dark:text-aiko-dark-300' },
  OFFLINE: { label: 'Offline', color: '#9ca3af', chip: 'bg-aiko-dark-50 text-aiko-dark-500 dark:bg-aiko-dark-800/60 dark:text-aiko-dark-400' },
};

const COUNT_KEY: Record<LiveDriverStatus, 'available' | 'busy' | 'restricted' | 'disconnected' | 'offline'> = {
  AVAILABLE: 'available',
  BUSY: 'busy',
  RESTRICTED: 'restricted',
  DISCONNECTED: 'disconnected',
  OFFLINE: 'offline',
};

function since(iso: string | null, now: number): string {
  if (!iso) return 'unknown';
  const seconds = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (seconds < 20) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours} h ago` : 'over a day ago';
}

function isStale(driver: LiveDriver, now: number): boolean {
  const at = driver.position?.recordedAt;
  return !at || now - Date.parse(at) > STALE_MS;
}

function vehicleName(driver: LiveDriver): string {
  return [driver.vehicleBrand, driver.vehicleModel].filter(Boolean).join(' ') || humanise(driver.vehicleType);
}

export function LiveMap() {
  const [showOffline, setShowOffline] = useState(false);
  const realtime = useRealtimeStatus();
  const { data, isLoading, isError, error, refetch, isFetching, dataUpdatedAt } = useGetLiveDriversManager({
    includeOffline: showOffline,
    refetchInterval: useFallbackInterval(30_000),
  });

  // Positions pushed over the socket, newer than what the last poll returned.
  const [pushed, setPushed] = useState<Record<string, AdminDriverLocation>>({});
  useRealtimeEvent<AdminDriverLocation>('ADMIN_DRIVER_LOCATION', (fix) => {
    setPushed((current) => {
      const previous = current[fix.driverId];
      if (previous && Date.parse(previous.recordedAt) >= Date.parse(fix.recordedAt)) return current;
      return { ...current, [fix.driverId]: fix };
    });
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LiveDriverStatus | ''>('');
  const [now, setNow] = useState(Date.now());
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const drivers = useMemo(() => {
    const term = search.trim().toLowerCase();
    const merged = (data?.drivers ?? []).map((driver) => {
      const fix = pushed[driver.driverId];
      const polledAt = driver.position?.recordedAt ? Date.parse(driver.position.recordedAt) : 0;
      if (!fix || Date.parse(fix.recordedAt) <= polledAt) return driver;
      return {
        ...driver,
        position: {
          lat: fix.lat,
          lng: fix.lng,
          heading: fix.heading,
          recordedAt: fix.recordedAt,
          source: 'live' as const,
        },
      };
    });
    return merged.filter((driver) => {
      if (statusFilter && driver.status !== statusFilter) return false;
      if (!term) return true;
      return [driver.name, driver.phone, driver.vehiclePlate]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(term));
    });
  }, [data, pushed, search, statusFilter]);

  const counts = data?.counts;

  return (
    <>
      <PageHeader
        title="Live Map" icon={MapPinned}
        subtitle={
          realtime === 'live'
            ? 'Every rider on shift, moving as it happens.'
            : 'Every rider on shift. Updates every 30 seconds while the live feed reconnects.'
        }
        action={
          <div className="flex items-center gap-3 text-sm text-aiko-dark-500">
            {dataUpdatedAt ? <span>Updated {since(new Date(dataUpdatedAt).toISOString(), now)}</span> : null}
            <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} /> Refresh
              </span>
            </Button>
          </div>
        }
      />

      {counts ? (
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-aiko-dark-900 px-3 py-1 font-medium text-white dark:bg-white dark:text-aiko-dark-900">
            {counts.online} on shift
          </span>
          {(Object.keys(STATUS) as LiveDriverStatus[]).map((key) => {
            const value = counts[COUNT_KEY[key]];
            if (key === 'OFFLINE' && !showOffline) return null;
            return (
              <button
                key={key}
                onClick={() => setStatusFilter(statusFilter === key ? '' : key)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-shadow',
                  STATUS[key].chip,
                  statusFilter === key && 'ring-2 ring-offset-1 ring-aiko-green-500',
                )}>
                <span className="h-2 w-2 rounded-full" style={{ background: STATUS[key].color }} />
                {value} {STATUS[key].label.toLowerCase()}
              </button>
            );
          })}
          <label className="ml-auto inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1 text-aiko-dark-600 dark:text-aiko-dark-300">
            <input
              type="checkbox"
              checked={showOffline}
              onChange={(event) => {
                setShowOffline(event.target.checked);
                if (!event.target.checked && statusFilter === 'OFFLINE') setStatusFilter('');
              }}
              className="h-4 w-4 accent-aiko-green-600"
            />
            Show offline riders{counts.offline ? ` (${counts.offline})` : ''}
          </label>
          {counts.noLocation > 0 ? (
            <span className="rounded-full px-3 py-1 text-aiko-dark-500">
              {counts.noLocation} without a location yet
            </span>
          ) : null}
        </div>
      ) : null}

      {isError ? (
        <ErrorState message={error?.message ?? 'Could not load drivers.'} onRetry={refetch} />
      ) : null}

      {data?.workHours && !data.workHours.open ? (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-200">
          Outside work hours ({data.workHours.start}–{data.workHours.end} Lagos time). Riders can
          finish orders they hold but cannot take new work.{' '}
          <Link to="/settings" className="font-medium underline">
            Change hours
          </Link>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-xl border border-aiko-dark-100 dark:border-aiko-dark-800 lg:col-span-3">
          <div className="h-[60vh] min-h-[420px] w-full lg:h-[calc(100vh-260px)]">
            <LiveDriverMap
              drivers={drivers}
              selectedId={selectedId}
              color={(driver) => STATUS[driver.status].color}
              label={(driver) => STATUS[driver.status].label}
              isStale={(driver) => isStale(driver, now)}
              vehicleName={vehicleName}
              since={(iso) => since(iso, now)}
            />
          </div>
          {!isLoading && data && data.drivers.length === 0 ? (
            <div className="pointer-events-none absolute inset-x-0 top-4 z-[500] mx-auto w-fit rounded-full bg-white/90 px-4 py-2 text-sm shadow dark:bg-aiko-dark-900/90">
              No riders on shift right now
            </div>
          ) : null}
        </div>

        <Card padded={false} className="flex max-h-[60vh] flex-col lg:max-h-[calc(100vh-260px)]">
          <div className="space-y-2 border-b border-aiko-dark-100 p-3 dark:border-aiko-dark-800">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aiko-dark-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name, phone or plate"
                className="pl-9"
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as LiveDriverStatus | '')}>
              <option value="">All statuses</option>
              {(Object.keys(STATUS) as LiveDriverStatus[])
                .filter((key) => key !== 'OFFLINE' || showOffline)
                .map((key) => (
                <option key={key} value={key}>
                  {STATUS[key].label}
                </option>
              ))}
            </Select>
          </div>

          <ul className="flex-1 divide-y divide-aiko-dark-100 overflow-y-auto dark:divide-aiko-dark-800">
            {isLoading ? (
              <li className="p-4 text-sm text-aiko-dark-500">Loading riders…</li>
            ) : drivers.length === 0 ? (
              <li className="p-4 text-sm text-aiko-dark-500">No riders match.</li>
            ) : (
              drivers.map((driver) => (
                <li key={driver.driverId}>
                  <button
                    onClick={() => setSelectedId(driver.driverId)}
                    disabled={!driver.position}
                    className={cn(
                      'flex w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-aiko-dark-50 disabled:cursor-default disabled:opacity-70 dark:hover:bg-aiko-dark-800/60',
                      selectedId === driver.driverId && 'bg-aiko-green-50 dark:bg-aiko-green-900/20',
                    )}>
                    <span
                      className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: STATUS[driver.status].color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-aiko-dark-900 dark:text-white">
                        {driver.name ?? 'Unnamed'}
                      </span>
                      <span className="block truncate text-xs text-aiko-dark-500">
                        {vehicleName(driver)}
                        {driver.vehiclePlate ? ` · ${driver.vehiclePlate}` : ''}
                      </span>
                      <span className={cn('block text-xs', isStale(driver, now) ? 'text-amber-600' : 'text-aiko-dark-400')}>
                        {driver.position ? `Seen ${since(driver.position.recordedAt, now)}` : 'No location yet'}
                        {driver.heldOrders ? ` · ${driver.heldOrders} order${driver.heldOrders > 1 ? 's' : ''}` : ''}
                      </span>
                    </span>
                    <Link
                      to={`/users/${driver.userId}`}
                      onClick={(event) => event.stopPropagation()}
                      className="mt-0.5 text-xs font-medium text-aiko-green-600 hover:underline">
                      Profile
                    </Link>
                  </button>
                </li>
              ))
            )}
          </ul>
        </Card>
      </div>
    </>
  );
}
