import { ArrowLeft, Repeat2, UserRoundPlus } from 'lucide-react';
import { AssignRiderDialog } from '@/components/AssignRiderDialog';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  Input,
  PageHeader,
  Spinner,
} from '@/components/ui';
import { dateTime, humanise, money, orderTone } from '@/lib/format';
import { useGetEntityHistoryManager } from '@/modules/audit/auditController';
import { useGetCurrentAdminManager } from '@/modules/auth/authController';
import { CancelOrderManager, useGetOrderByIdManager } from '@/modules/orders/ordersController';
import { parseApiError } from '@/utils/parseApiError';

const TERMINAL = ['DELIVERED', 'COMPLETED', 'CANCELLED', 'NO_DRIVER_FOUND'];
/** A rider holds it but has not collected the package yet: it can still be moved. */
const REASSIGNABLE = ['RESERVED', 'DRIVER_ARRIVING_PICKUP'];

export function OrderDetail() {
  const { id = '' } = useParams();
  const [reason, setReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const { data: admin } = useGetCurrentAdminManager();
  const isAdmin = Boolean(admin?.roles.includes('ADMIN'));

  const { data: order, isLoading, isError, error, refetch } = useGetOrderByIdManager({
    orderId: id,
  });

  const { data: history } = useGetEntityHistoryManager({ entity: 'ORDER', entityId: id });

  const { cancelOrder, isLoading: cancelling } = CancelOrderManager();

  async function handleCancel() {
    setCancelError(null);

    try {
      await cancelOrder({ id, reason: reason.trim() });
      setReason('');
    } catch (e) {
      setCancelError(parseApiError(e));
    }
  }

  if (isLoading) return <Spinner label="Loading order…" />;
  if (isError || !order) {
    return <ErrorState message={error?.message ?? 'Could not load this order.'} onRetry={refetch} />;
  }

  const canCancel = !TERMINAL.includes(order.status);

  return (
    <>
      <Link
        to="/orders"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-aiko-dark-500 hover:text-aiko-green-600">
        <ArrowLeft className="h-4 w-4" />
        Back to orders
      </Link>

      <PageHeader
        title={`${order.pickupLocation} → ${order.dropoffLocation}`}
        subtitle={`Placed ${dateTime(order.createdAt)}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {order.assignedById ? (
              <Badge tone="blue" dot={false}>
                Assigned by admin
              </Badge>
            ) : null}
            <Badge tone={orderTone(order.status)}>{humanise(order.status)}</Badge>
            {isAdmin &&
            !order.driverId &&
            (order.status === 'SEARCHING_FOR_DRIVER' || order.status === 'NO_DRIVER_FOUND') ? (
              <Button size="sm" onClick={() => setAssignOpen(true)}>
                <UserRoundPlus className="h-3.5 w-3.5" />
                {order.status === 'NO_DRIVER_FOUND' ? 'Revive & assign rider' : 'Assign rider'}
              </Button>
            ) : null}
            {isAdmin && order.driverId && REASSIGNABLE.includes(order.status) ? (
              <Button size="sm" variant="outline" onClick={() => setReassignOpen(true)}>
                <Repeat2 className="h-3.5 w-3.5" />
                Move to another rider
              </Button>
            ) : null}
          </div>
        }
      />

      <AssignRiderDialog
        orderId={assignOpen ? order.id : null}
        revive={order.status === 'NO_DRIVER_FOUND'}
        onClose={() => setAssignOpen(false)}
      />

      <AssignRiderDialog
        orderId={reassignOpen ? order.id : null}
        currentRider={{ name: order.driver?.user?.name ?? null }}
        onClose={() => setReassignOpen(false)}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Delivery" />
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="What is being sent" value={order.description || 'Not specified'} />
              <Field label="Vehicle" value={order.vehicleType} />
              <Field label="Pickup" value={order.pickupLocation} />
              {order.dropoffs && order.dropoffs.length > 1 ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs uppercase tracking-wide text-aiko-dark-500">
                    Drop-offs ({order.dropoffs.filter((d) => d.status === 'DELIVERED').length} of{' '}
                    {order.dropoffs.length} delivered)
                  </dt>
                  <dd className="mt-1">
                    <ol className="space-y-1.5">
                      {order.dropoffs.map((stop) => (
                        <li key={stop.id} className="flex items-start gap-2 text-sm">
                          <span
                            className={
                              stop.status === 'DELIVERED'
                                ? 'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-aiko-green-600 text-[11px] font-bold text-white'
                                : 'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-aiko-dark-200 text-[11px] font-bold text-aiko-dark-700 dark:bg-aiko-dark-700 dark:text-white'
                            }>
                            {stop.status === 'DELIVERED' ? '✓' : stop.sequence}
                          </span>
                          <span className="text-aiko-dark-900 dark:text-white">
                            {stop.location}
                            {stop.phone ? <span className="text-aiko-dark-500"> · {stop.phone}</span> : null}
                            {stop.deliveredAt ? (
                              <span className="text-aiko-dark-500">
                                {' '}
                                · delivered {new Date(stop.deliveredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            ) : null}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </dd>
                </div>
              ) : (
                <Field label="Drop-off" value={order.dropoffLocation} />
              )}
              <Field label="Distance" value={`${order.distanceKm.toFixed(1)} km`} />
              <Field label="Estimated duration" value={`${Math.round(order.durationMins)} min`} />
            </dl>
          </Card>

          <Card>
            <CardHeader title="Money" />
            <dl className="grid gap-4 sm:grid-cols-3">
              <Field label="Fare" value={money(order.fare, order.currency)} />
              <Field label="Driver earns" value={money(order.driverEarnings, order.currency)} />
              <Field label="Platform fee" value={money(order.platformFee, order.currency)} />
              <Field label="Method" value={humanise(order.paymentMethod)} />
              <Field label="Payment" value={humanise(order.paymentStatus)} />
            </dl>
          </Card>

          {order.cancellationReason ? (
            <Card className="border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-900/20">
              <CardHeader title="Cancellation reason" />
              <p className="text-sm text-red-700 dark:text-red-200">{order.cancellationReason}</p>
            </Card>
          ) : null}

          <Card>
            <CardHeader
              title="Admin history"
              subtitle="Actions staff have taken on this order."
            />
            {!history?.length ? (
              <p className="text-sm text-aiko-dark-500">
                Nothing yet — no admin has touched this order.
              </p>
            ) : (
              <ul className="divide-y divide-aiko-dark-100 dark:divide-aiko-dark-800">
                {history.map((entry) => (
                  <li key={entry.id} className="py-3">
                    <p className="text-sm text-aiko-dark-800 dark:text-aiko-dark-200">
                      {entry.summary}
                    </p>
                    <p className="text-xs text-aiko-dark-500">
                      {entry.actorName ?? 'System'} · {dateTime(entry.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Customer" />
            <p className="text-sm font-medium text-aiko-dark-900 dark:text-white">
              {order.user?.name ?? 'Unknown'}
            </p>
            <p className="text-sm text-aiko-dark-500">{order.user?.phone ?? '—'}</p>
          </Card>

          <Card>
            <CardHeader title="Driver" />
            {order.driver ? (
              <>
                <p className="text-sm font-medium text-aiko-dark-900 dark:text-white">
                  {order.driver.user?.name ?? 'Unknown'}
                </p>
                <p className="text-sm text-aiko-dark-500">{order.driver.user?.phone ?? '—'}</p>
                <p className="mt-1 text-xs text-aiko-dark-500">
                  {order.driver.vehicleType}
                  {order.driver.vehiclePlate ? ` · ${order.driver.vehiclePlate}` : ''}
                </p>
                <Link
                  to={`/drivers/${order.driver.id}`}
                  className="mt-3 inline-block text-sm font-medium text-aiko-green-600 hover:underline">
                  View driver →
                </Link>
              </>
            ) : (
              <p className="text-sm text-aiko-dark-500">Nobody has claimed this order.</p>
            )}
          </Card>

          {canCancel ? (
            <Card>
              <CardHeader
                title="Cancel order"
                subtitle="The reason is shown to both parties and recorded in the audit trail."
              />
              <Input
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Why is this being cancelled?"
              />
              {cancelError ? <p className="mt-2 text-sm text-red-600">{cancelError}</p> : null}
              <Button
                variant="danger"
                className="mt-3 w-full"
                loading={cancelling}
                disabled={reason.trim().length < 3}
                onClick={() => void handleCancel()}>
                Cancel this order
              </Button>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-aiko-dark-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-aiko-dark-900 dark:text-white">{value}</dd>
    </div>
  );
}
