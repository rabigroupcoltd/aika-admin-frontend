import { Clock, Phone, RotateCcw, UserRoundPlus, UserX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AssignRiderDialog, waitingLabel } from '@/components/AssignRiderDialog';
import { Badge, Button, Card, CardHeader, cn } from '@/components/ui';
import { money } from '@/lib/format';
import type { UnassignedOrder } from '@/modules/dispatch/type';

/** After this long without a rider, an order is flagged for a human to step in. */
export const NEEDS_ATTENTION_SECONDS = 60;

/**
 * Orders nobody has claimed, oldest first, with a one-click assign. Hidden when
 * every order has a rider, so it only takes space when there is work to do.
 */
export function NeedsRiderCard({
  orders,
  fetchedAt,
}: {
  orders?: UnassignedOrder[];
  /** When `orders` was fetched — waiting times are counted on from there. */
  fetchedAt: number;
}) {
  const [assigning, setAssigning] = useState<UnassignedOrder | null>(null);
  const [, tick] = useState(0);

  // Waiting times are counted from the last poll; tick so they keep moving.
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 5_000);
    return () => clearInterval(timer);
  }, []);

  if (!orders?.length) return null;

  const searching = orders.filter((o) => o.status === 'SEARCHING_FOR_DRIVER').length;
  const closed = orders.length - searching;

  return (
    <>
      <Card className="mb-6 scroll-mt-24 border-amber-200 dark:border-amber-900/50">
        <span id="needs-rider" className="sr-only" />
        <CardHeader
          icon={UserRoundPlus}
          title="Needs a rider"
          subtitle={[
            searching ? `${searching} still searching` : null,
            closed ? `${closed} closed with no rider — can still be revived` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        />

        <ul className="space-y-2">
          {orders.map((order) => (
            <OrderRow key={order.id} order={order} fetchedAt={fetchedAt} onAssign={() => setAssigning(order)} />
          ))}
        </ul>
      </Card>

      <AssignRiderDialog
        orderId={assigning?.id ?? null}
        revive={assigning?.status === 'NO_DRIVER_FOUND'}
        onClose={() => setAssigning(null)}
      />
    </>
  );
}

function OrderRow({
  order,
  fetchedAt,
  onAssign,
}: {
  order: UnassignedOrder;
  fetchedAt: number;
  onAssign: () => void;
}) {
  const closed = order.status === 'NO_DRIVER_FOUND';
  const waiting = order.waitingSeconds + Math.round((Date.now() - fetchedAt) / 1000);
  const urgent = closed || waiting >= NEEDS_ATTENTION_SECONDS * 3;
  const attention = waiting >= NEEDS_ATTENTION_SECONDS;

  const reviveLeft = order.reviveUntil
    ? Math.max(0, Math.round((Date.parse(order.reviveUntil) - Date.now()) / 60_000))
    : null;

  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-2xl border p-3.5 animate-in fade-in-0 slide-in-from-top-2 duration-300 motion-reduce:animate-none sm:flex-row sm:items-center',
        urgent
          ? 'border-red-200 bg-red-50/50 dark:border-red-900/50 dark:bg-red-900/10'
          : attention
            ? 'border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-900/10'
            : 'border-aiko-dark-200/80 dark:border-aiko-dark-800',
      )}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {closed ? (
            <Badge tone="red">No driver found</Badge>
          ) : (
            <span
              className={cn(
                'inline-flex items-center gap-1 text-xs font-bold',
                urgent ? 'text-red-600' : attention ? 'text-amber-700 dark:text-amber-300' : 'text-aiko-dark-500',
              )}>
              <Clock className="h-3.5 w-3.5" />
              Waiting {waitingLabel(waiting)}
            </span>
          )}
          <Badge tone="neutral" dot={false}>
            {order.vehicleType.toLowerCase()}
          </Badge>
          <span className="tabular text-xs font-semibold text-aiko-dark-700 dark:text-aiko-dark-200">
            {money(order.fare, order.currency)}
          </span>
          {order.declinedBy ? (
            <span className="inline-flex items-center gap-1 text-xs text-red-600">
              <UserX className="h-3.5 w-3.5" />
              Handed back by {order.declinedBy.name ?? 'a rider'}
            </span>
          ) : null}
        </div>
        <Link
          to={`/orders/${order.id}`}
          className="mt-1 block truncate text-sm font-semibold text-aiko-dark-900 hover:text-aiko-green-700 dark:text-white">
          {order.pickupLocation} → {order.dropoffLocation}
        </Link>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-aiko-dark-500">
          <span>{order.customer?.name ?? 'Customer'}</span>
          {order.customer?.phone ? (
            <a href={`tel:${order.customer.phone}`} className="inline-flex items-center gap-1 font-medium text-aiko-green-600 hover:underline dark:text-aiko-green-300">
              <Phone className="h-3 w-3" />
              {order.customer.phone}
            </a>
          ) : null}
          {closed && reviveLeft != null ? <span>Can be revived for {reviveLeft} more min</span> : null}
        </p>
      </div>

      <Button size="sm" variant={closed ? 'outline' : 'primary'} onClick={onAssign} className="shrink-0">
        {closed ? <RotateCcw className="h-3.5 w-3.5" /> : <UserRoundPlus className="h-3.5 w-3.5" />}
        {closed ? 'Revive & assign' : 'Assign rider'}
      </Button>
    </li>
  );
}
