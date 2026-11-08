import { ArrowRight, Bike, PackageCheck, Search } from 'lucide-react';
import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { CountUp } from '@/components/CountUp';
import { Card, CardHeader, cn } from '@/components/ui';
import type { AdminSummary } from '@/modules/admin/type';

interface LiveOrdersCardProps {
  liveOrders?: AdminSummary['liveOrders'];
}

export function LiveOrdersCard({ liveOrders }: LiveOrdersCardProps) {
  const searching = liveOrders?.searching ?? 0;
  const reserved = liveOrders?.reserved ?? 0;
  const inTransit = liveOrders?.inTransit ?? 0;
  const total = searching + reserved + inTransit;

  return (
    <Card className="mb-6">
      <CardHeader
        title="Live orders"
        subtitle={total ? `${total} order${total === 1 ? '' : 's'} moving through the pipeline right now` : 'No orders in progress right now'}
        action={
          <Link
            to="/dispatch"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-aiko-green-600 hover:text-aiko-green-700 dark:text-aiko-green-300">
            Dispatch activity <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {total > 0 ? (
        <div className="mb-5 flex h-2 overflow-hidden rounded-full bg-aiko-dark-100 dark:bg-aiko-dark-800">
          <div className="bg-amber-400 transition-all" style={{ width: `${(searching / total) * 100}%` }} />
          <div className="bg-blue-500 transition-all" style={{ width: `${(reserved / total) * 100}%` }} />
          <div className="bg-aiko-green-500 transition-all" style={{ width: `${(inTransit / total) * 100}%` }} />
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Stage
          icon={Search}
          label="Searching"
          value={searching}
          hint="On the market, no rider yet"
          tone="amber"
          to="/orders?status=SEARCHING_FOR_DRIVER"
          alert={searching > 0}
        />
        <Stage
          icon={PackageCheck}
          label="Reserved"
          value={reserved}
          hint="Rider assigned, not collected"
          tone="blue"
          to="/orders?status=RESERVED"
        />
        <Stage
          icon={Bike}
          label="In transit"
          value={inTransit}
          hint="Parcel is on the way"
          tone="green"
          to="/orders?status=IN_TRANSIT"
        />
      </div>
    </Card>
  );
}

const STAGE_TONES = {
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300',
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300',
  green: 'bg-aiko-green-50 text-aiko-green-600 dark:bg-aiko-green-900/40 dark:text-aiko-green-300',
};

function Stage({
  icon: Icon,
  label,
  value,
  hint,
  tone,
  to,
  alert,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: number;
  hint: string;
  tone: keyof typeof STAGE_TONES;
  to: string;
  alert?: boolean;
}) {
  return (
    <Link
      to={to}
      className={cn(
        'group flex items-center gap-4 rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-lift',
        alert
          ? 'border-amber-200 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-900/10'
          : 'border-aiko-dark-200/80 dark:border-aiko-dark-800',
      )}>
      <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', STAGE_TONES[tone])}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="tabular text-2xl font-bold text-aiko-dark-900 dark:text-white">
            <CountUp value={value} />
          </span>
          <span className="text-sm font-semibold text-aiko-dark-700 dark:text-aiko-dark-200">{label}</span>
        </div>
        <p className="truncate text-xs text-aiko-dark-500">{hint}</p>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-aiko-dark-300 transition-transform group-hover:translate-x-0.5 group-hover:text-aiko-dark-500" />
    </Link>
  );
}
