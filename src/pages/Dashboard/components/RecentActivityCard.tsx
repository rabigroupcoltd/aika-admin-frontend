import { Activity, CheckCircle2, LifeBuoy, UserPlus, XCircle } from 'lucide-react';
import { Card, CardHeader, EmptyState, Skeleton, cn } from '@/components/ui';
import { money, relative } from '@/lib/format';
import type { ActivityItem } from '@/modules/admin/type';

interface RecentActivityCardProps {
  items?: ActivityItem[];
  isLoading: boolean;
}

const KINDS: Record<ActivityItem['type'], { icon: typeof Activity; tile: string }> = {
  ORDER_COMPLETED: {
    icon: CheckCircle2,
    tile: 'bg-aiko-green-50 text-aiko-green-600 dark:bg-aiko-green-900/40 dark:text-aiko-green-300',
  },
  ORDER_CANCELLED: { icon: XCircle, tile: 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300' },
  DRIVER_REGISTERED: { icon: UserPlus, tile: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300' },
  SUPPORT_TICKET: { icon: LifeBuoy, tile: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300' },
};

export function RecentActivityCard({ items, isLoading }: RecentActivityCardProps) {
  return (
    <Card>
      <CardHeader
        icon={Activity}
        title="Recent activity"
        subtitle="Newest first · updates every 30 seconds"
      />
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : !items?.length ? (
        <EmptyState icon={Activity} title="Nothing has happened yet" hint="Orders, sign-ups and tickets show up here." />
      ) : (
        <ul className="-mx-2 max-h-[340px] space-y-0.5 overflow-y-auto">
          {items.map((item, index) => {
            const kind = KINDS[item.type] ?? KINDS.ORDER_COMPLETED;
            return (
              <li
                key={`${item.entityId}-${index}`}
                className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-aiko-dark-50 dark:hover:bg-aiko-dark-800/50">
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', kind.tile)}>
                  <kind.icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-aiko-dark-800 dark:text-aiko-dark-100">
                    {item.summary}
                  </p>
                  <p className="text-xs text-aiko-dark-500">{relative(item.at)}</p>
                </div>
                {item.amount != null ? (
                  <span className="tabular shrink-0 text-sm font-semibold text-aiko-green-600 dark:text-aiko-green-300">
                    {money(item.amount)}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
