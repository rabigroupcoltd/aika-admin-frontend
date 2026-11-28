import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import { getToken } from '@/constants/api_management/MyHttpHelperWithToken';
import { DISPATCH_QUERY_KEY } from '@/modules/dispatch/dispatchController';
import { DRIVERS_QUERY_KEY } from '@/modules/drivers/driversController';
import { ORDERS_QUERY_KEY } from '@/modules/orders/ordersController';
import { USERS_QUERY_KEY } from '@/modules/users/usersController';

/** Codes the server sends to the `admin` room (see backend websocket-events.ts). */
export type AdminCode = 'ADMIN_ORDER' | 'ADMIN_DRIVER_LOCATION' | 'ADMIN_DRIVER_STATUS' | 'ADMIN_ALERT';

export interface AdminDriverLocation {
  driverId: string;
  lat: number;
  lng: number;
  heading: number | null;
  recordedAt: string;
}

export interface AdminOrderEvent {
  event:
    | 'CREATED'
    | 'ACCEPTED'
    | 'RESERVED'
    | 'STATUS_CHANGED'
    | 'CANCELLED'
    | 'NO_DRIVER_FOUND'
    | 'ASSIGNMENT_DECLINED';
  order: { id: string; status: string | null; driverId: string | null };
  assignedByAdmin: boolean;
}

/** `off` = not an admin, so no socket; `connecting` covers reconnect attempts too. */
export type RealtimeStatus = 'off' | 'connecting' | 'live';

type Listener = (data: any) => void;

interface RealtimeContextValue {
  status: RealtimeStatus;
  subscribe: (code: AdminCode, listener: Listener) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  status: 'off',
  subscribe: () => () => undefined,
});

/**
 * The socket lives next to the REST API, at its origin. In development the
 * API base is relative (`/api`, proxied by Vite), so the socket goes to this
 * page's origin and Vite proxies `/socket.io` too. VITE_SOCKET_URL overrides.
 */
function socketOrigin(): string {
  const explicit = import.meta.env.VITE_SOCKET_URL;
  if (explicit) return explicit.replace(/\/$/, '');
  const api = import.meta.env.VITE_API_BASE_URL || '/api';
  try {
    return new URL(api, window.location.origin).origin;
  } catch {
    return window.location.origin;
  }
}

/** Debounce so a burst of events (an order moving through statuses) is one refetch. */
function useDebouncedInvalidate() {
  const queryClient = useQueryClient();
  const pending = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  return useCallback(
    (...keys: string[][]) => {
      keys.forEach((key) => pending.current.add(JSON.stringify(key)));
      if (timer.current) return;
      timer.current = setTimeout(() => {
        const batch = [...pending.current];
        pending.current.clear();
        timer.current = null;
        batch.forEach((key) => void queryClient.invalidateQueries({ queryKey: JSON.parse(key) }));
      }, 400);
    },
    [queryClient],
  );
}

export function RealtimeProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [status, setStatus] = useState<RealtimeStatus>('off');
  const listeners = useRef(new Map<AdminCode, Set<Listener>>());
  const invalidate = useDebouncedInvalidate();

  useEffect(() => {
    const token = getToken();
    if (!enabled || !token) {
      setStatus('off');
      return;
    }

    setStatus('connecting');
    const socket: Socket = io(`${socketOrigin()}/ride`, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 15_000,
    });

    socket.on('connected', () => setStatus('live'));
    socket.on('disconnect', () => setStatus('connecting'));
    socket.on('connect_error', () => setStatus('connecting'));
    socket.on('error', (payload: { code?: string }) => {
      // An expired token will not get better by retrying; REST will send us to login.
      if (payload?.code === 'UNAUTHORIZED') {
        socket.io.opts.reconnection = false;
        setStatus('connecting');
      }
    });

    socket.on('info', (envelope: { code: string; data: unknown }) => {
      const code = envelope?.code as AdminCode;
      if (code === 'ADMIN_ORDER') {
        invalidate([DISPATCH_QUERY_KEY], [ORDERS_QUERY_KEY], ['admin', 'summary'], ['admin', 'live-drivers'], ['admin', 'activity']);
      } else if (code === 'ADMIN_DRIVER_STATUS') {
        invalidate(['admin', 'live-drivers'], ['admin', 'summary']);
      } else if (code === 'ADMIN_ALERT') {
        const kind = (envelope.data as { kind?: string } | null)?.kind;
        if (kind === 'USER_REGISTERED' || kind === 'KYC_SUBMITTED') {
          invalidate([USERS_QUERY_KEY], [DRIVERS_QUERY_KEY], ['admin', 'summary']);
        }
      }
      listeners.current.get(code)?.forEach((listener) => listener(envelope.data));
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [enabled, invalidate]);

  const subscribe = useCallback((code: AdminCode, listener: Listener) => {
    const set = listeners.current.get(code) ?? new Set<Listener>();
    set.add(listener);
    listeners.current.set(code, set);
    return () => {
      set.delete(listener);
    };
  }, []);

  const value = useMemo(() => ({ status, subscribe }), [status, subscribe]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtimeStatus(): RealtimeStatus {
  return useContext(RealtimeContext).status;
}

/** Run `listener` for every event with this code while the component is mounted. */
export function useRealtimeEvent<T = unknown>(code: AdminCode, listener: (data: T) => void) {
  const { subscribe } = useContext(RealtimeContext);
  const latest = useRef(listener);
  latest.current = listener;
  useEffect(() => subscribe(code, (data) => latest.current(data as T)), [code, subscribe]);
}

/** Poll slowly while the socket is pushing updates, and normally when it is not. */
export function useFallbackInterval(normalMs: number, liveMs = 60_000): number {
  return useRealtimeStatus() === 'live' ? Math.max(normalMs, liveMs) : normalMs;
}
