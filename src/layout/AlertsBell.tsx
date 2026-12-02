import { Bell, Package, ShieldCheck, Truck, UserPlus, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import showToast from '@/components/CustomToastContainer';
import { cn } from '@/components/ui';
import { addAlert, clearAlerts, markAlertsSeen, useAdminAlerts, type AdminAlert } from '@/realtime/alerts';
import { playChime } from '@/realtime/chime';
import { useRealtimeEvent } from '@/realtime/RealtimeProvider';
import {
  enableDesktopAlerts,
  restoreDesktopAlerts,
  useDesktopAlertState,
  type DesktopAlertState,
} from '@/realtime/webPush';

const KIND_ICONS: Record<AdminAlert['kind'], typeof Bell> = {
  USER_REGISTERED: UserPlus,
  KYC_SUBMITTED: ShieldCheck,
  ORDER_CREATED: Package,
  ORDER_STATUS: Truck,
};

/**
 * Receives ADMIN_ALERT events: adds them to the list and, for important ones,
 * toasts and chimes. With the tab in the background, the service worker shows
 * the desktop notification when web push is on; otherwise the page shows it.
 */
function useAlertFeed(muted: boolean) {
  const navigate = useNavigate();
  const desktop = useDesktopAlertState();
  const desktopRef = useRef(desktop);
  desktopRef.current = desktop;

  useEffect(() => {
    void restoreDesktopAlerts();
  }, []);

  // A click on a web push notification focuses this tab and asks it to navigate.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'aiko-admin:open' && typeof event.data.link === 'string') navigate(event.data.link);
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [navigate]);

  useRealtimeEvent<AdminAlert>('ADMIN_ALERT', (alert) => {
    if (!alert?.id) return;
    addAlert(alert);
    if (!alert.important) return;

    if (!muted) playChime();

    // "Visible" is not enough: a dashboard window behind another app still
    // counts as visible on Windows. Only treat it as seen when it has focus.
    const beingLookedAt = document.visibilityState === 'visible' && document.hasFocus();

    if (beingLookedAt) {
      showToast.info(alert.title);
    } else if (
      // With web push on, the service worker shows it; otherwise the page does.
      desktopRef.current !== 'on' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        const notification = new Notification(alert.title, {
          body: alert.body,
          tag: alert.tag,
          icon: '/logo-mark.png',
        });
        notification.onclick = () => {
          window.focus();
          navigate(alert.link);
          notification.close();
        };
      } catch {
        // Some browsers only allow notifications from a service worker.
      }
    }
  });
}

export function AlertsBell({ muted, onToggleMuted }: { muted: boolean; onToggleMuted: () => void }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const { items, unread } = useAdminAlerts();
  const desktop = useDesktopAlertState();

  useAlertFeed(muted);

  useEffect(() => {
    if (open) markAlertsSeen();
  }, [open, items]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (panel.current && !panel.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const needsSetup = desktop === 'off';

  return (
    <div ref={panel} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}
        aria-expanded={open}
        className="relative rounded-xl p-2.5 text-aiko-dark-500 transition-colors hover:bg-aiko-dark-100 hover:text-aiko-dark-800 dark:text-aiko-dark-300 dark:hover:bg-aiko-dark-800 dark:hover:text-white">
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 ? (
          <span className="tabular absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : needsSetup ? (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500" />
        ) : null}
      </button>

      {open ? (
        <div
          className={cn(
            'absolute right-0 top-12 z-40 flex max-h-[min(32rem,calc(100vh-5rem))] w-[22rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border shadow-xl',
            'border-aiko-dark-200 bg-white dark:border-aiko-dark-700 dark:bg-aiko-dark-900',
          )}>
          <div className="flex items-center justify-between border-b border-aiko-dark-100 px-4 py-3 dark:border-aiko-dark-800">
            <span className="text-sm font-bold text-aiko-dark-900 dark:text-white">Notifications</span>
            <div className="flex items-center gap-1">
              <button
                onClick={onToggleMuted}
                aria-pressed={!muted}
                title={muted ? 'Alert sound off' : 'Alert sound on'}
                className="rounded-lg p-1.5 text-aiko-dark-500 hover:bg-aiko-dark-100 dark:text-aiko-dark-300 dark:hover:bg-aiko-dark-800">
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              {items.length ? (
                <button
                  onClick={clearAlerts}
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-aiko-dark-500 hover:bg-aiko-dark-100 dark:text-aiko-dark-300 dark:hover:bg-aiko-dark-800">
                  Clear
                </button>
              ) : null}
            </div>
          </div>

          <DesktopRow state={desktop} />

          <ul className="flex-1 overflow-y-auto">
            {items.length === 0 ? (
              <li className="px-4 py-10 text-center text-sm text-aiko-dark-400">
                New sign-ups, rider documents and order updates will show up here.
              </li>
            ) : (
              items.map((alert) => {
                const Icon = KIND_ICONS[alert.kind] ?? Bell;
                return (
                  <li key={alert.id}>
                    <Link
                      to={alert.link}
                      onClick={() => setOpen(false)}
                      className="flex gap-3 px-4 py-3 transition-colors hover:bg-aiko-dark-50 dark:hover:bg-aiko-dark-800/60">
                      <span
                        className={cn(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                          alert.important
                            ? 'bg-aiko-green-50 text-aiko-green-700 dark:bg-aiko-green-900/40 dark:text-aiko-green-300'
                            : 'bg-aiko-dark-100 text-aiko-dark-500 dark:bg-aiko-dark-800 dark:text-aiko-dark-300',
                        )}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-aiko-dark-900 dark:text-white">
                          {alert.title}
                        </span>
                        {alert.body ? (
                          <span className="block truncate text-xs text-aiko-dark-500 dark:text-aiko-dark-400">
                            {alert.body}
                          </span>
                        ) : null}
                        <span className="mt-0.5 block text-[11px] text-aiko-dark-400">{timeAgo(alert.at)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function DesktopRow({ state }: { state: DesktopAlertState }) {
  const text: Record<DesktopAlertState, string> = {
    unsupported: 'This browser cannot show desktop notifications.',
    off: 'Get a desktop notification even when this tab is closed.',
    working: 'Turning on desktop notifications…',
    blocked: 'Desktop notifications are blocked. Allow them in this site’s browser settings.',
    'tab-only': 'Desktop notifications are on while the dashboard is open in a tab.',
    on: 'Desktop notifications are on, even with the dashboard closed.',
  };

  return (
    <div className="flex items-center gap-3 border-b border-aiko-dark-100 bg-aiko-dark-50 px-4 py-2.5 text-xs text-aiko-dark-600 dark:border-aiko-dark-800 dark:bg-aiko-dark-800/40 dark:text-aiko-dark-300">
      <span className="flex-1">{text[state]}</span>
      {state === 'off' ? (
        <button
          onClick={() => void enableDesktopAlerts()}
          className="shrink-0 rounded-lg bg-aiko-green-600 px-2.5 py-1.5 font-semibold text-white hover:bg-aiko-green-700">
          Turn on
        </button>
      ) : null}
    </div>
  );
}

function timeAgo(iso: string): string {
  const seconds = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (seconds < 60) return 'Just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString();
}
