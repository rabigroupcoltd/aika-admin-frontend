import { TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardHeader, Skeleton } from '@/components/ui';
import { useChartTheme } from '@/hooks/useChartTheme';
import type { TrendPoint } from '@/modules/admin/type';
import { SERIES, shortDay } from './chartSeries';

interface OrdersTrendChartProps {
  data?: TrendPoint[];
  isLoading: boolean;
}

export function OrdersTrendChart({ data, isLoading }: OrdersTrendChartProps) {
  const theme = useChartTheme();
  const placed = (data ?? []).reduce((sum, d) => sum + d.orders, 0);
  const delivered = (data ?? []).reduce((sum, d) => sum + d.delivered, 0);

  return (
    <Card className="lg:col-span-2">
      <CardHeader
        icon={TrendingUp}
        title="Orders"
        subtitle="Last 14 days"
        action={
          <div className="flex gap-4 text-xs">
            <Legend color={SERIES[0]} label="Placed" value={placed} />
            <Legend color={SERIES[1]} label="Delivered" value={delivered} />
          </div>
        }
      />
      {isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data ?? []} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <defs>
                <linearGradient id="fill-placed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={SERIES[0]} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={SERIES[0]} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="fill-delivered" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={SERIES[1]} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={SERIES[1]} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={theme.grid} vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={shortDay}
                tick={{ fontSize: 12, fill: theme.axis }}
                axisLine={false}
                tickLine={false}
                minTickGap={16}
              />
              <YAxis tick={{ fontSize: 12, fill: theme.axis }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                labelFormatter={(value: string) => shortDay(value)}
                contentStyle={theme.tooltip}
                labelStyle={theme.tooltipLabel}
                cursor={{ stroke: theme.axis, strokeDasharray: '3 3' }}
              />
              <Area
                type="monotone"
                dataKey="orders"
                name="Placed"
                stroke={SERIES[0]}
                strokeWidth={2.5}
                fill="url(#fill-placed)"
                activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
              />
              <Area
                type="monotone"
                dataKey="delivered"
                name="Delivered"
                stroke={SERIES[1]}
                strokeWidth={2.5}
                fill="url(#fill-delivered)"
                activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <span className="flex items-center gap-1.5 text-aiko-dark-500">
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      {label}
      <span className="tabular font-bold text-aiko-dark-900 dark:text-white">{value}</span>
    </span>
  );
}
