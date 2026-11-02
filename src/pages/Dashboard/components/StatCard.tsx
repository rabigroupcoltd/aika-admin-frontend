import type { ComponentType, ReactNode } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { Card, cn } from '@/components/ui';

type StatTone = 'green' | 'blue' | 'amber' | 'violet';

const TONES: Record<StatTone, { tile: string; stroke: string }> = {
  green: {
    tile: 'bg-aiko-green-50 text-aiko-green-600 dark:bg-aiko-green-900/40 dark:text-aiko-green-300',
    stroke: '#0D8A41',
  },
  blue: { tile: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300', stroke: '#2563EB' },
  amber: { tile: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300', stroke: '#D97706' },
  violet: { tile: 'bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-300', stroke: '#7C3AED' },
};

interface StatCardProps {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: ReactNode;
  footer?: ReactNode;
  tone?: StatTone;
  /** Optional recent values, oldest first, drawn as a sparkline. */
  spark?: number[];
}

export function StatCard({ icon: Icon, label, value, footer, tone = 'green', spark }: StatCardProps) {
  const colors = TONES[tone];
  const gradientId = `spark-${label.replace(/\W+/g, '')}`;

  return (
    <Card className="group relative overflow-hidden transition-shadow hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-aiko-dark-500">{label}</p>
          <p className="tabular mt-1.5 truncate text-[28px] font-bold leading-none tracking-tight text-aiko-dark-900 dark:text-white">
            {value}
          </p>
        </div>
        <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', colors.tile)}>
          <Icon className="h-5 w-5" />
        </span>
      </div>

      {spark && spark.length > 1 ? (
        <div className="-mx-5 mt-3 h-12">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={spark.map((v, i) => ({ i, v }))} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colors.stroke} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={colors.stroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={colors.stroke}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : null}

      {footer ? <p className={cn('text-xs', spark && spark.length > 1 ? 'mt-1' : 'mt-4')}>{footer}</p> : null}
    </Card>
  );
}
