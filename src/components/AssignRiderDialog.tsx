import { Bike, MapPin, Phone, Search, Star, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Avatar, Badge, Button, EmptyState, Input, Skeleton, cn } from '@/components/ui';
import {
  AssignOrderManager,
  ReassignOrderManager,
  useGetAssignableRidersManager,
} from '@/modules/dispatch/dispatchController';
import type { AssignableRider } from '@/modules/dispatch/type';
import { parseApiError } from '@/utils/parseApiError';

export function waitingLabel(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/**
 * Pick a rider for an unclaimed order, or (with `currentRider`) move an order
 * from the rider who holds it to another one. Riders with warnings can still be
 * chosen once the admin confirms (usually after phoning them); blocked riders cannot.
 */
export function AssignRiderDialog({
  orderId,
  revive,
  currentRider,
  onClose,
}: {
  orderId: string | null;
  /** The order closed as "No driver found" — assigning revives it. */
  revive?: boolean;
  /** Set to move the order off this rider (reassign) instead of assigning it fresh. */
  currentRider?: { name: string | null } | null;
  onClose: () => void;
}) {
  const reassigning = Boolean(currentRider);
  const open = Boolean(orderId);
  const { data, isLoading, isError, error, refetch } = useGetAssignableRidersManager({ orderId, enabled: open });
  const { assignOrder, isLoading: assignLoading } = AssignOrderManager();
  const { reassignOrder, isLoading: reassignLoading } = ReassignOrderManager();
  const assigning = assignLoading || reassignLoading;
  const [reason, setReason] = useState('');

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    setSearch('');
    setSelectedId(null);
    setConfirmed(false);
    setSubmitError(null);
    setReason('');
  }, [orderId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const riders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.riders ?? []).filter(
      (r) =>
        !term ||
        [r.name, r.phone, r.vehiclePlate].filter(Boolean).some((f) => String(f).toLowerCase().includes(term)),
    );
  }, [data, search]);

  const selected = data?.riders.find((r) => r.driverId === selectedId) ?? null;
  const needsConfirm = Boolean(selected?.warnings.length);

  if (!open) return null;

  async function submit() {
    if (!selected || !orderId) return;
    setSubmitError(null);
    try {
      const variables = { orderId, driverId: selected.driverId, confirmWarnings: needsConfirm && confirmed };
      if (reassigning) await reassignOrder({ ...variables, reason });
      else await assignOrder(variables);
      onClose();
    } catch (e) {
      setSubmitError(parseApiError(e));
      void refetch();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={reassigning ? 'Move to another rider' : 'Assign a rider'}>
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-aiko-dark-950/50 backdrop-blur-sm" />

      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-in fade-in-0 slide-in-from-bottom-4 duration-200 sm:rounded-3xl dark:bg-aiko-dark-900">
        <div className="flex items-start gap-3 border-b border-aiko-dark-100 p-5 dark:border-aiko-dark-800">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-aiko-green-50 text-aiko-green-600 dark:bg-aiko-green-900/40 dark:text-aiko-green-300">
            <Bike className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold tracking-tight text-aiko-dark-900 dark:text-white">
              {reassigning ? 'Move to another rider' : 'Assign a rider'}
            </h2>
            {data ? (
              <p className="mt-0.5 truncate text-sm text-aiko-dark-500">
                {data.order.pickupLocation} → {data.order.dropoffLocation}
              </p>
            ) : null}
            {reassigning ? (
              <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
                <strong>{currentRider?.name ?? 'The current rider'}</strong> has this order now. Moving it tells them to
                stop, gives it to the rider you pick, and tells the customer their rider changed.
              </p>
            ) : null}
            {revive ? (
              <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
                This order closed as “No driver found”. Assigning it reopens it and tells the customer a rider is coming.
              </p>
            ) : null}
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-aiko-dark-400 hover:bg-aiko-dark-100 hover:text-aiko-dark-700 dark:hover:bg-aiko-dark-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-aiko-dark-100 p-4 dark:border-aiko-dark-800">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aiko-dark-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone or plate" className="pl-9" />
          </div>
          <p className="mt-2 text-xs text-aiko-dark-500">
            Riders ready to go are listed first, then by distance to the pickup. Call the rider before assigning if they have warnings.
          </p>
        </div>

        <div className="min-h-[200px] flex-1 overflow-y-auto p-2">
          {isLoading ? (
            <div className="space-y-2 p-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-2xl" />
              ))}
            </div>
          ) : isError ? (
            <p className="p-6 text-center text-sm text-red-600">{error?.message ?? 'Could not load riders.'}</p>
          ) : riders.length === 0 ? (
            <EmptyState
              icon={Bike}
              title={data?.riders.length ? 'No rider matches' : 'No approved riders for this vehicle'}
              hint={data?.riders.length ? 'Try another search.' : `Approve a ${data?.order.vehicleType.toLowerCase() ?? ''} rider in KYC first.`}
            />
          ) : (
            <ul className="space-y-1">
              {riders.map((rider) => (
                <RiderRow
                  key={rider.driverId}
                  rider={rider}
                  selected={rider.driverId === selectedId}
                  onSelect={() => {
                    setSelectedId(rider.driverId);
                    setConfirmed(false);
                    setSubmitError(null);
                  }}
                />
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-3 border-t border-aiko-dark-100 bg-aiko-dark-50/60 p-4 dark:border-aiko-dark-800 dark:bg-aiko-dark-900">
          {selected && needsConfirm ? (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-aiko-green-600"
              />
              <span>
                <strong className="font-semibold">{selected.name ?? 'This rider'}</strong> has warnings:{' '}
                {selected.warnings.join(', ').toLowerCase()}. I have checked with them — assign anyway.
              </span>
            </label>
          ) : null}

          {reassigning ? (
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={300}
              placeholder="Reason (optional), e.g. rider not moving, phone off"
            />
          ) : null}

          {submitError ? (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600 dark:bg-red-900/30 dark:text-red-300">
              {submitError === 'ORDER_ALREADY_RESERVED' ? 'Another rider has just taken this order.' : submitError}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              loading={assigning}
              disabled={!selected || Boolean(selected.blockedReason) || (needsConfirm && !confirmed)}
              onClick={() => void submit()}>
              {selected
                ? `${reassigning ? 'Move' : 'Assign'} to ${selected.name?.split(' ')[0] ?? 'rider'}`
                : 'Choose a rider'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RiderRow({
  rider,
  selected,
  onSelect,
}: {
  rider: AssignableRider;
  selected: boolean;
  onSelect: () => void;
}) {
  const disabled = Boolean(rider.blockedReason);
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        disabled={disabled}
        className={cn(
          'flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-colors',
          selected
            ? 'border-aiko-green-500 bg-aiko-green-50/70 ring-4 ring-aiko-green-500/10 dark:bg-aiko-green-900/20'
            : 'border-transparent hover:bg-aiko-dark-50 dark:hover:bg-aiko-dark-800/60',
          disabled && 'cursor-not-allowed opacity-50',
        )}>
        <span className="relative">
          <Avatar name={rider.name} src={rider.photoUrl} size="md" />
          <span
            className={cn(
              'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-aiko-dark-900',
              rider.online && rider.onShift ? 'bg-aiko-green-500' : 'bg-aiko-dark-300',
            )}
          />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-aiko-dark-900 dark:text-white">{rider.name ?? 'Unnamed rider'}</span>
            {rider.rating ? (
              <span className="inline-flex items-center gap-0.5 text-xs text-aiko-dark-500">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {rider.rating.toFixed(1)}
              </span>
            ) : null}
          </span>
          <span className="block truncate text-xs text-aiko-dark-500">
            {rider.vehicle || rider.vehicleType}
            {rider.vehiclePlate ? ` · ${rider.vehiclePlate}` : ''}
          </span>
          {rider.blockedReason || rider.warnings.length ? (
            <span className="mt-1.5 flex flex-wrap gap-1">
              {rider.blockedReason ? <Badge tone="red">{rider.blockedReason}</Badge> : null}
              {rider.warnings.map((w) => (
                <Badge key={w} tone="amber">
                  {w}
                </Badge>
              ))}
            </span>
          ) : (
            <span className="mt-1.5 inline-flex">
              <Badge tone="green">Ready</Badge>
            </span>
          )}
        </span>

        <span className="shrink-0 text-right">
          <span className="flex items-center justify-end gap-1 text-sm font-bold text-aiko-dark-900 dark:text-white">
            <MapPin className="h-3.5 w-3.5 text-aiko-dark-400" />
            {rider.distanceKm == null ? '—' : `${rider.distanceKm} km`}
          </span>
          <span className="block text-xs text-aiko-dark-500">
            {rider.held}/{rider.capacity} orders
          </span>
          {rider.phone ? (
            <a
              href={`tel:${rider.phone}`}
              onClick={(e) => e.stopPropagation()}
              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-aiko-green-600 hover:underline dark:text-aiko-green-300">
              <Phone className="h-3 w-3" />
              Call
            </a>
          ) : null}
        </span>
      </button>
    </li>
  );
}
