import { AlertTriangle, ArrowRight, CheckCircle2, MapPinned, Package, UserRoundPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CountUp } from '@/components/CountUp';
import { money } from '@/lib/format';
import type { AdminSummary } from '@/modules/admin/type';

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function WelcomeHero({
  name,
  data,
  isAdmin,
  needsRider = 0,
}: {
  name: string | null | undefined;
  data?: AdminSummary;
  isAdmin: boolean;
  /** Orders with no rider that an admin should step in on. */
  needsRider?: number;
}) {
  const now = new Date();
  const firstName = name?.trim().split(/\s+/)[0];
  const pendingKyc = data?.drivers.pendingKyc ?? 0;
  const urgent = data?.support.urgent ?? 0;

  return (
    <section className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#21B85A] via-aiko-green-600 to-aiko-green-900 p-6 text-white shadow-lift sm:p-8">
      {/* Dotted delivery route, echoing the store artwork. */}
      <svg
        aria-hidden
        className="pointer-events-none absolute -right-10 top-0 hidden h-full w-[55%] opacity-40 md:block"
        viewBox="0 0 400 200"
        preserveAspectRatio="none"
        fill="none">
        <path
          d="M10 170 C 90 160, 120 60, 200 90 S 320 150, 390 30"
          stroke="white"
          strokeWidth="3"
          strokeDasharray="2 10"
          strokeLinecap="round"
        />
        <circle cx="390" cy="30" r="7" fill="#D4FF3A" />
        <circle cx="10" cy="170" r="6" stroke="white" strokeWidth="3" />
      </svg>
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-white/[0.06]" />

      <div className="relative">
        <p className="text-sm font-medium text-white/75">
          {now.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {greeting(now.getHours())}
          {firstName ? `, ${firstName}` : ''}
        </h1>
        <p className="mt-2 max-w-xl text-sm text-white/85 sm:text-base">
          {data ? (
            <>
              <strong className="font-bold text-white"><CountUp value={data.orders.today} /></strong> order
              {data.orders.today === 1 ? '' : 's'} today,{' '}
              <strong className="font-bold text-white">
                <CountUp value={data.revenue.today} format={(n) => money(Math.round(n), data.revenue.currency)} />
              </strong> in
              revenue and{' '}
              <strong className="font-bold text-aiko-lime-400">
                {data.drivers.online == null ? '—' : <CountUp value={data.drivers.online} />}
              </strong> rider
              {data.drivers.online === 1 ? '' : 's'} on the road.
            </>
          ) : (
            'Here is what is happening across Aiko right now.'
          )}
        </p>

        {needsRider > 0 || pendingKyc > 0 || urgent > 0 ? (
          <div className="mt-5 flex flex-wrap gap-2">
            {needsRider > 0 ? (
              <a
                href="#needs-rider"
                className="group inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-red-600 transition-transform hover:-translate-y-0.5">
                <UserRoundPlus className="h-4 w-4" />
                {needsRider} order{needsRider === 1 ? '' : 's'} need{needsRider === 1 ? 's' : ''} a rider
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </a>
            ) : null}
            {pendingKyc > 0 && isAdmin ? (
              <Link
                to="/kyc"
                className="group inline-flex items-center gap-2 rounded-full bg-aiko-lime-400 px-4 py-2 text-sm font-bold text-aiko-green-950 transition-transform hover:-translate-y-0.5">
                <CheckCircle2 className="h-4 w-4" />
                Review {pendingKyc} rider{pendingKyc === 1 ? '' : 's'} waiting on KYC
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : null}
            {urgent > 0 ? (
              <Link
                to="/support"
                className="group inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-red-600 transition-transform hover:-translate-y-0.5">
                <AlertTriangle className="h-4 w-4" />
                {urgent} urgent ticket{urgent === 1 ? '' : 's'}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : null}
          </div>
        ) : (
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur">
            <CheckCircle2 className="h-4 w-4 text-aiko-lime-400" />
            Nothing needs your attention right now
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <QuickLink to="/orders" icon={Package} label="Orders" />
          {isAdmin ? <QuickLink to="/live-map" icon={MapPinned} label="Live map" /> : null}
        </div>
      </div>
    </section>
  );
}

function QuickLink({
  to,
  icon: Icon,
  label,
}: {
  to: string;
  icon: typeof Package;
  label: string;
}) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-sm font-semibold backdrop-blur transition-colors hover:bg-white/20">
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  );
}
