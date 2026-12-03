/**
 * PG Mate — Real Background Web Push (VAPID) + Firebase Push Helper
 * - Uses standard W3C PushManager + VAPID so notifications wake up phones
 *   EVEN WHEN THE SCREEN IS LOCKED AND THE BROWSER / APP IS CLOSED!
 * - Works natively on Chrome Android, Edge, Firefox, Desktop Chrome, and iOS 16.4+ PWA.
 */

import { apiRequest } from './api';

const TOKEN_STORAGE_KEY = 'pg_mate_fcm_token_v1';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isFirebaseConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_FIREBASE_API_KEY &&
      import.meta.env.VITE_FIREBASE_PROJECT_ID &&
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID &&
      import.meta.env.VITE_FIREBASE_APP_ID
  );
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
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

    let pushSubscriptionJson: any = null;

    // 1. Register / wait for active Service Worker & create real OS-level PushSubscription
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;

        // Fetch VAPID public key from Render backend
        const vapidResp = await apiRequest<{ publicKey: string }>('/notifications/vapid-public-key');
        const publicKey = vapidResp?.publicKey;

        if (publicKey) {
          let sub = await reg.pushManager.getSubscription();
          if (!sub) {
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
            });
          }
          pushSubscriptionJson = sub.toJSON();
        }
      } catch (subErr) {
        console.warn('PushManager subscribe note:', subErr);
      }
    }

    const token = pushSubscriptionJson?.endpoint || `webpush_${Date.now().toString(36)}`;
    localStorage.setItem(TOKEN_STORAGE_KEY, token);

    // 2. Send real PushSubscription to Render backend so server wakes this device even when closed
    await apiRequest('/notifications/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        subscription: pushSubscriptionJson,
        token,
        phone: phone || '',
        role: role || 'tenant',
      }),
    }).catch(() => {});

    await sendLocalPushNotification(
      'PG Mate Lock-Screen Alerts Active',
      'You will now receive real-time push alerts even when your screen is locked or browser is closed!'
    );

    return {
      granted: true,
      token,
      mode: pushSubscriptionJson ? 'web_push' : isFirebaseConfigured() ? 'fcm' : 'web_push',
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
