import { Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardHeader, Skeleton } from '@/components/ui';
import { useChartTheme } from '@/hooks/useChartTheme';
import { money } from '@/lib/format';
import type { TrendPoint } from '@/modules/admin/type';
import { SERIES, shortDay } from './chartSeries';

interface RevenueBarChartProps {
  data?: TrendPoint[];
  isLoading: boolean;
}

function compact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}m`;
  if (value >= 1000) return `${Math.round(value / 1000)}k`;
  return String(value);
}

export function RevenueBarChart({ data, isLoading }: RevenueBarChartProps) {
  const theme = useChartTheme();
  const total = (data ?? []).reduce((sum, d) => sum + d.revenue, 0);

  return (
    <Card>
      <CardHeader
        icon={Wallet}
        title="Revenue"
        subtitle="Delivered orders, last 14 days"
        action={
          <span className="tabular shrink-0 text-lg font-bold text-aiko-dark-900 dark:text-white">{money(total)}</span>
        }
      />
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data ?? []} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <defs>
                <linearGradient id="fill-revenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34D46A" />
                  <stop offset="100%" stopColor={SERIES[0]} />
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
              <YAxis
                tick={{ fontSize: 12, fill: theme.axis }}
                axisLine={false}
                tickLine={false}
                tickFormatter={compact}
              />
              <Tooltip
                formatter={(value: number) => money(value)}
                labelFormatter={(value: string) => shortDay(value)}
                contentStyle={theme.tooltip}
                labelStyle={theme.tooltipLabel}
                cursor={{ fill: theme.cursor }}
              />
              <Bar dataKey="revenue" name="Revenue" fill="url(#fill-revenue)" radius={[6, 6, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
