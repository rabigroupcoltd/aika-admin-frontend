import { Bike } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui';
import { useChartTheme } from '@/hooks/useChartTheme';
import { humanise, money } from '@/lib/format';
import type { VehicleSplit } from '@/modules/admin/type';
import { SERIES } from './chartSeries';

interface VehicleSplitChartProps {
  data?: VehicleSplit[];
  isLoading: boolean;
}

export function VehicleSplitChart({ data, isLoading }: VehicleSplitChartProps) {
  const theme = useChartTheme();
  const total = (data ?? []).reduce((sum, d) => sum + d.orders, 0);

  return (
    <Card>
      <CardHeader icon={Bike} title="By vehicle" subtitle="All time" />
      {isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : !data?.length ? (
        <EmptyState icon={Bike} title="No orders yet" hint="The split appears after the first delivery." />
      ) : (
        <>
          <div className="relative h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="orders"
                  nameKey="vehicleType"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={3}
                  cornerRadius={6}
                  stroke="none">
                  {data.map((_, index) => (
                    <Cell key={index} fill={SERIES[index % SERIES.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [value, humanise(name)]}
                  contentStyle={theme.tooltip}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular text-2xl font-bold text-aiko-dark-900 dark:text-white">{total}</span>
              <span className="text-xs text-aiko-dark-500">orders</span>
            </div>
          </div>

          <ul className="mt-4 space-y-2">
            {data.map((row, index) => (
              <li key={row.vehicleType} className="flex items-center gap-3 text-sm">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: SERIES[index % SERIES.length] }} />
                <span className="flex-1 font-medium text-aiko-dark-700 dark:text-aiko-dark-200">
                  {humanise(row.vehicleType)}
                </span>
                <span className="tabular text-aiko-dark-500">
                  {total ? Math.round((row.orders / total) * 100) : 0}%
                </span>
                <span className="tabular w-24 text-right font-semibold text-aiko-dark-900 dark:text-white">
                  {money(row.revenue)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
