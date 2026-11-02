import { Menu, Moon, Search, Sun } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/components/ui';
import { useTheme } from '@/hooks/useTheme';
import { clearToken } from '@/constants/api_management/MyHttpHelperWithToken';
import { useGetAdminSummaryManager } from '@/modules/admin/adminController';
import { useGetCurrentAdminManager } from '@/modules/auth/authController';
import { AppSidebar } from './AppSidebar';
import { CommandPalette } from './CommandPalette';
import { navSections } from './nav';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const { data: summary } = useGetAdminSummaryManager({ refetchInterval: 60_000 });

  const { data: currentAdmin } = useGetCurrentAdminManager();
  const isAdmin = Boolean(currentAdmin?.roles.includes('ADMIN'));

  const counts = { pendingKyc: summary?.drivers.pendingKyc, openTickets: summary?.support.open };
  const sections = useMemo(
    () => navSections(counts, isAdmin),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [counts.pendingKyc, counts.openTickets, isAdmin],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function signOut() {
    clearToken();
    navigate('/login', { replace: true });
  }

  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <div className="flex h-full bg-aiko-dark-50 dark:bg-aiko-dark-950">
      {sidebarOpen ? (
        <button
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-aiko-dark-950/50 backdrop-blur-[2px] lg:hidden"
        />
      ) : null}

      <AppSidebar
        open={sidebarOpen}
        isAdmin={isAdmin}
        counts={counts}
        admin={currentAdmin ? { name: currentAdmin.name, email: currentAdmin.email } : undefined}
        onClose={() => setSidebarOpen(false)}
        onSignOut={signOut}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            'sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b px-4 lg:px-8',
            'border-aiko-dark-200/70 bg-white/80 backdrop-blur-md dark:border-aiko-dark-800 dark:bg-aiko-dark-900/80',
          )}>
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="rounded-lg p-2 text-aiko-dark-600 hover:bg-aiko-dark-100 lg:hidden dark:text-aiko-dark-300 dark:hover:bg-aiko-dark-800">
            <Menu className="h-5 w-5" />
          </button>

          <button
            onClick={() => setPaletteOpen(true)}
            className={cn(
              'flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border px-3 text-left text-sm transition-colors sm:max-w-xs',
              'border-aiko-dark-200 bg-aiko-dark-50 text-aiko-dark-400 hover:border-aiko-dark-300',
              'dark:border-aiko-dark-700 dark:bg-aiko-dark-800/60 dark:hover:border-aiko-dark-600',
            )}>
            <Search className="h-4 w-4 shrink-0" />
            <span className="flex-1 truncate">Jump to a page…</span>
            <kbd className="hidden rounded-md border border-aiko-dark-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-aiko-dark-500 sm:inline dark:border-aiko-dark-700 dark:bg-aiko-dark-900">
              {isMac ? '⌘' : 'Ctrl'} K
            </kbd>
          </button>

          <div className="ml-auto flex items-center gap-2">
            {summary ? (
              <div className="hidden items-center gap-2 lg:flex">
                <LivePill
                  to="/orders?status=SEARCHING_FOR_DRIVER"
                  label="Searching"
                  value={summary.liveOrders.searching}
                  tone={summary.liveOrders.searching > 0 ? 'amber' : 'muted'}
                />
                <LivePill to="/orders" label="In transit" value={summary.liveOrders.inTransit} tone="blue" />
                <LivePill
                  to={isAdmin ? '/live-map' : '/'}
                  label="Riders online"
                  value={summary.drivers.online ?? '—'}
                  tone="green"
                  pulse={(summary.drivers.online ?? 0) > 0}
                />
              </div>
            ) : null}

            <button
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="rounded-xl p-2.5 text-aiko-dark-500 transition-colors hover:bg-aiko-dark-100 hover:text-aiko-dark-800 dark:text-aiko-dark-300 dark:hover:bg-aiko-dark-800 dark:hover:text-white">
              {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
          </div>
        </header>

        <main key={pathname} className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1440px] p-4 animate-in fade-in-0 slide-in-from-bottom-1 duration-300 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} sections={sections} />
    </div>
  );
}

const PILL_TONES = {
  amber: 'text-amber-500',
  blue: 'text-blue-500',
  green: 'text-aiko-green-500',
  muted: 'text-aiko-dark-300 dark:text-aiko-dark-600',
};

function LivePill({
  to,
  label,
  value,
  tone,
  pulse,
}: {
  to: string;
  label: string;
  value: number | string;
  tone: keyof typeof PILL_TONES;
  pulse?: boolean;
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2 rounded-full border border-aiko-dark-200 bg-white px-3 py-1.5 text-xs transition-colors hover:border-aiko-dark-300 dark:border-aiko-dark-700 dark:bg-aiko-dark-900 dark:hover:border-aiko-dark-600">
      <span className={cn('h-2 w-2 rounded-full bg-current', PILL_TONES[tone], pulse && 'live-dot')} />
      <span className="tabular font-bold text-aiko-dark-900 dark:text-white">{value}</span>
      <span className="text-aiko-dark-500">{label}</span>
    </Link>
  );
}
