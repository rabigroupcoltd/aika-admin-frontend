import { getApps, initializeApp } from 'firebase/app';
import { deleteToken, getMessaging, getToken, isSupported } from 'firebase/messaging';
import { useSyncExternalStore } from 'react';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';

/**
 * Desktop notifications for admins.
 *
 * - `on`: this browser is registered for web push, so alerts arrive even with
 *   every dashboard tab closed. The service worker shows them.
 * - `tab-only`: permission granted, but web push is not configured or not
 *   supported here, so the page shows notifications itself while it is open.
 * - `off`: not asked yet. `blocked`: denied in the browser's site settings.
 */
export type DesktopAlertState = 'unsupported' | 'off' | 'blocked' | 'working' | 'tab-only' | 'on';

const env = import.meta.env;
const FIREBASE_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
const VAPID_KEY = env.VITE_FIREBASE_VAPID_KEY;

export const webPushConfigured = Boolean(
  FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.projectId &&
    FIREBASE_CONFIG.messagingSenderId &&
    FIREBASE_CONFIG.appId &&
    VAPID_KEY,
);

const TOKEN_KEY = 'aiko-admin-push-token';
const DEVICE_KEY = 'aiko-admin-device-id';
const SW_URL = '/firebase-messaging-sw.js';

function initialState(): DesktopAlertState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  if (Notification.permission === 'granted') return 'tab-only';
  return 'off';
}

let state: DesktopAlertState = initialState();
const listeners = new Set<() => void>();

function setState(next: DesktopAlertState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private window: the registration still works for this session.
  }
}

function deviceId(): string {
  let id = read(DEVICE_KEY);
  if (!id) {
    id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now());
    write(DEVICE_KEY, id);
  }
  return id;
}

function browserName(): string {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : '';
  return `Admin dashboard · ${browser}${os ? ` on ${os}` : ''}`;
}

async function messaging() {
  if (!webPushConfigured || !('serviceWorker' in navigator) || !(await isSupported())) return null;
  const app = getApps()[0] ?? initializeApp(FIREBASE_CONFIG);
  return getMessaging(app);
}

/** Get this browser's FCM token and hand it to the API. Returns true when push is live. */
async function register(): Promise<boolean> {
  const instance = await messaging();
  if (!instance) return false;

  const registration = await navigator.serviceWorker.register(SW_URL);
  const token = await getToken(instance, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  if (!token) return false;

  await AxiosWithToken.post('/notifications/devices', {
    token,
    platform: 'WEB',
    deviceId: deviceId(),
    deviceName: browserName(),
  });
  write(TOKEN_KEY, token);
  return true;
}

/** Ask for permission (must run from a click) and switch desktop alerts on. */
export async function enableDesktopAlerts(): Promise<void> {
  if (state === 'unsupported') return;
  setState('working');

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    setState(permission === 'denied' ? 'blocked' : 'off');
    return;
  }

  try {
    setState((await register()) ? 'on' : 'tab-only');
  } catch (e) {
    console.warn('Web push registration failed; falling back to in-tab notifications', e);
    setState('tab-only');
  }
}

/** On load: if permission was granted before, refresh the token quietly. */
export async function restoreDesktopAlerts(): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    if (await register()) setState('on');
  } catch (e) {
    console.warn('Could not refresh the web push token', e);
  }
}

/** On sign-out: stop pushes to this browser. Needs the auth token, so call it before clearing that. */
export async function disableDesktopAlerts(): Promise<void> {
  const token = read(TOKEN_KEY);
  if (!token) return;
  write(TOKEN_KEY, null);

  await Promise.allSettled([
    AxiosWithToken.delete('/notifications/devices', { data: { token } }),
    messaging().then((instance) => (instance ? deleteToken(instance) : false)),
  ]);
  if (state === 'on') setState('tab-only');
}

export function useDesktopAlertState(): DesktopAlertState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => state,
  );
}
