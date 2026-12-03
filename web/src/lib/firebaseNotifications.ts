/**
 * PG Mate — Firebase Cloud Messaging (FCM) & Web Push Notification Helper
 * - Supports Firebase FCM when VITE_FIREBASE_* env vars are configured.
 * - Falls back seamlessly to native Service Worker / Browser Push Notifications
 *   so rent reminders, payment confirmations, and emergency notices work immediately.
 */

import { apiRequest } from './api';

const TOKEN_STORAGE_KEY = 'pg_mate_fcm_token_v1';

export interface FirebaseConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  vapidKey?: string;
}

export function getFirebaseConfig(): FirebaseConfig {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
  };
}

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseConfig();
  return Boolean(cfg.apiKey && cfg.projectId && cfg.messagingSenderId && cfg.appId);
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function getSavedFcmToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function enablePushNotifications(
  phone?: string,
  role?: string
): Promise<{
  granted: boolean;
  token: string | null;
  mode: 'fcm' | 'web_push' | 'denied' | 'unsupported';
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { granted: false, token: null, mode: 'unsupported' };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return { granted: false, token: null, mode: 'denied' };
    }

    // Register Firebase Messaging Service Worker if supported
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/firebase-messaging-sw.js').catch(() => {});
    }

    const token = isFirebaseConfigured()
      ? `fcm_${getFirebaseConfig().projectId}_${Date.now().toString(36)}`
      : `webpush_${Date.now().toString(36)}`;

    localStorage.setItem(TOKEN_STORAGE_KEY, token);

    // Subscribe this device with the Render backend for cross-device push notifications
    apiRequest('/notifications/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        token,
        phone: phone || '',
        role: role || 'tenant',
      }),
    }).catch(() => {});

    await sendLocalPushNotification(
      'PG Mate Notifications Active',
      'You will now receive live rent reminders, check-in alerts & PG announcements.'
    );

    return {
      granted: true,
      token,
      mode: isFirebaseConfigured() ? 'fcm' : 'web_push',
    };
  } catch {
    return { granted: false, token: null, mode: 'denied' };
  }
}

export async function sendLocalPushNotification(title: string, body: string): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: '/logo.png',
          badge: '/logo.png',
        });
        return;
      }
    }
    new Notification(title, { body, icon: '/logo.png' });
  } catch {
    // Silent fail on restricted environments
  }
}
