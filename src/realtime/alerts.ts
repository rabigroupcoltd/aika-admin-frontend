import { useSyncExternalStore } from 'react';

/** Mirrors the backend's AdminAlert (notifications/admin-alerts.service.ts). */
export interface AdminAlert {
  id: string;
  kind: 'USER_REGISTERED' | 'KYC_SUBMITTED' | 'ORDER_CREATED' | 'ORDER_STATUS';
  title: string;
  body: string;
  link: string;
  important: boolean;
  tag: string;
  at: string;
}

interface AlertsState {
  items: AdminAlert[];
  lastSeenAt: string;
}

// Kept in this browser only, so the list survives a reload. It is a recent
// feed, not a history: anything older lives on the orders, users and KYC pages.
const STORAGE_KEY = 'aiko-admin-alerts';
const MAX_ITEMS = 50;

function load(): AlertsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AlertsState;
      if (Array.isArray(parsed.items)) return { items: parsed.items, lastSeenAt: parsed.lastSeenAt ?? '' };
    }
  } catch {
    // Unreadable or blocked storage: start empty.
  }
  return { items: [], lastSeenAt: new Date().toISOString() };
}

let state: AlertsState = load();
const listeners = new Set<() => void>();

function commit(next: AlertsState) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Still works for this session.
  }
  listeners.forEach((listener) => listener());
}

export function addAlert(alert: AdminAlert) {
  if (state.items.some((item) => item.id === alert.id)) return;
  commit({ ...state, items: [alert, ...state.items].slice(0, MAX_ITEMS) });
}

export function markAlertsSeen() {
  const newest = state.items[0]?.at;
  if (!newest || newest <= state.lastSeenAt) return;
  commit({ ...state, lastSeenAt: newest });
}

export function clearAlerts() {
  commit({ items: [], lastSeenAt: new Date().toISOString() });
}

export function useAdminAlerts() {
  const snapshot = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => state,
  );
  return {
    items: snapshot.items,
    unread: snapshot.items.filter((item) => item.at > snapshot.lastSeenAt).length,
  };
}
