import { Bike, Package, TrendingDown, TrendingUp, Users as UsersIcon, Wallet } from 'lucide-react';
import { CountUp } from '@/components/CountUp';
import { Card, Skeleton, cn } from '@/components/ui';
import { money } from '@/lib/format';
import {
  useGetActivityManager,
  useGetAdminSummaryManager,
  useGetOrderTrendManager,
  useGetVehicleSplitManager,
} from '@/modules/admin/adminController';
import { useGetCurrentAdminManager } from '@/modules/auth/authController';
import { useGetUnassignedOrdersManager } from '@/modules/dispatch/dispatchController';
import { needsAttention } from '@/realtime/chime';
import { useFallbackInterval } from '@/realtime/RealtimeProvider';
import { LiveOrdersCard } from './components/LiveOrdersCard';
import { NEEDS_ATTENTION_SECONDS, NeedsRiderCard } from './components/NeedsRiderCard';
import { OrdersTrendChart } from './components/OrdersTrendChart';
import { RecentActivityCard } from './components/RecentActivityCard';
import { RevenueBarChart } from './components/RevenueBarChart';
import { StatCard } from './components/StatCard';
import { VehicleSplitChart } from './components/VehicleSplitChart';
import { WelcomeHero } from './components/WelcomeHero';

export function Dashboard() {
  const summary = useGetAdminSummaryManager();
  const trend = useGetOrderTrendManager({ days: 14 });
  const split = useGetVehicleSplitManager();
  const activity = useGetActivityManager({ limit: 15, refetchInterval: 30_000 });
  const { data: admin } = useGetCurrentAdminManager();
  const isAdmin = Boolean(admin?.roles.includes('ADMIN'));
  const unassigned = useGetUnassignedOrdersManager({
    enabled: isAdmin,
    refetchInterval: useFallbackInterval(15_000),
  });
  const sinceFetch = Math.max(0, Math.round((Date.now() - unassigned.dataUpdatedAt) / 1000));

  if (summary.isLoading) return <DashboardSkeleton />;

  const data = summary.data;
  const change = data?.orders.changePercent ? Number(data.orders.changePercent) : null;
  const orderSpark = trend.data?.map((d) => d.orders);
  const revenueSpark = trend.data?.map((d) => d.revenue);

  return (
    <>
      <WelcomeHero
        name={admin?.name}
        data={data}
        isAdmin={isAdmin}
        needsRider={
          (unassigned.data ?? []).filter((o) =>
            needsAttention(o, o.waitingSeconds + sinceFetch, NEEDS_ATTENTION_SECONDS),
          ).length
        }
      />

      {isAdmin ? <NeedsRiderCard orders={unassigned.data} fetchedAt={unassigned.dataUpdatedAt} /> : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Package}
          label="Orders today"
          value={<CountUp value={data?.orders.today ?? 0} />}
          spark={orderSpark}
          footer={
            change == null ? (
              <span className="text-aiko-dark-500">No orders yesterday to compare</span>
            ) : (
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold',
                  change >= 0
                    ? 'bg-aiko-green-50 text-aiko-green-700 dark:bg-aiko-green-900/40 dark:text-aiko-green-300'
                    : 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300',
                )}>
                {change >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                {Math.abs(change)}% vs yesterday
              </span>
            )
          }
        />
        <StatCard
          icon={Wallet}
          label="Revenue today"
          tone="blue"
          value={<CountUp value={data?.revenue.today ?? 0} format={(n) => money(Math.round(n), data?.revenue.currency)} />}
          spark={revenueSpark}
          footer={<span className="text-aiko-dark-500">{money(data?.revenue.week)} this week</span>}
        />
        <StatCard
          icon={Bike}
          label="Riders online"
          tone="amber"
          value={data?.drivers.online == null ? '—' : <CountUp value={data.drivers.online} />}
          footer={
            data?.drivers.online == null ? (
              <span className="text-aiko-dark-500">Presence unavailable</span>
            ) : (
              <OnlineBar online={data.drivers.online} approved={data.drivers.approved} />
            )
          }
        />
        <StatCard
          icon={UsersIcon}
          label="Users"
          tone="violet"
          value={<CountUp value={data?.users.total ?? 0} />}
          footer={
            <span className="font-semibold text-aiko-green-600 dark:text-aiko-green-300">
              +{data?.users.newThisWeek ?? 0} joined this week
            </span>
          }
        />
      </div>

      <LiveOrdersCard liveOrders={data?.liveOrders} />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <OrdersTrendChart data={trend.data} isLoading={trend.isLoading} />
        <VehicleSplitChart data={split.data} isLoading={split.isLoading} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <RevenueBarChart data={trend.data} isLoading={trend.isLoading} />
        <RecentActivityCard items={activity.data} isLoading={activity.isLoading} />
      </div>
    </>
  );
}

function OnlineBar({ online, approved }: { online: number; approved: number }) {
  const pct = approved ? Math.min(100, Math.round((online / approved) * 100)) : 0;
  return (
    <span className="block">
      <span className="mb-1.5 flex justify-between text-aiko-dark-500">
        <span>of {approved} approved riders</span>
        <span className="tabular font-semibold text-aiko-dark-700 dark:text-aiko-dark-200">{pct}%</span>
      </span>
      <span className="block h-1.5 overflow-hidden rounded-full bg-aiko-dark-100 dark:bg-aiko-dark-800">
        <span className="block h-full rounded-full bg-amber-500 transition-all" style={{ width: `${pct}%` }} />
      </span>
    </span>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <Skeleton className="mb-6 h-52 w-full rounded-3xl" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-3 h-8 w-20" />
            <Skeleton className="mt-5 h-3 w-32" />
          </Card>
        ))}
      </div>
      <Skeleton className="mb-6 h-36 w-full rounded-2xl" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}
