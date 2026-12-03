import webpush, { PushSubscription } from 'web-push';

export type ServerNotificationType =
  | 'rent_reminder'
  | 'payment_confirmation'
  | 'notice'
  | 'maintenance'
  | 'complaint_update'
  | 'emergency'
  | 'checkin';

export interface ServerNotification {
  id: string;
  type: ServerNotificationType;
  title: string;
  message: string;
  target_phone: string; // 'all' | 'owner' | 10-digit phone
  created_at: string;
  read_by: string[];
}

interface DeviceSubscription {
  key: string;
  phone: string;
  role: string;
  subscription?: PushSubscription;
  fcmToken?: string;
  updated_at: string;
}

const VAPID_PUBLIC_KEY =
  process.env.VAPID_PUBLIC_KEY ||
  'BLGCrwXzreZXz2IFf8Ut58FRLz0Xn1z16bTkBWFOVG3wV6uA6tKHuvJTIpPyTQNTfKQFAER54KCTvBmDbKxbbL4';
const VAPID_PRIVATE_KEY =
  process.env.VAPID_PRIVATE_KEY ||
  'TiEoLkqJkZBhKXeTToj7Cdp3FvYNjcL5H5R9-o-z1Z8';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:support@pgmate.in';

try {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
} catch (err) {
  console.warn('VAPID setup note:', err);
}

const notificationsStore: ServerNotification[] = [];
const deviceSubscriptions = new Map<string, DeviceSubscription>();

const normalizePhone = (p?: string): string => {
  if (!p) return '';
  if (p === 'all' || p === 'owner') return p;
  const digits = p.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
};

const readableDate = () =>
  new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export class NotificationService {
  static getVapidPublicKey(): string {
    return VAPID_PUBLIC_KEY;
  }

  static subscribeDevice(data: {
    subscription?: PushSubscription;
    token?: string;
    phone?: string;
    role?: string;
  }): { subscribed: boolean; webPushActive: boolean } {
    const cleanPhone = normalizePhone(data.phone);
    const role = data.role || 'tenant';

    if (data.subscription && data.subscription.endpoint) {
      deviceSubscriptions.set(data.subscription.endpoint, {
        key: data.subscription.endpoint,
        phone: cleanPhone,
        role,
        subscription: data.subscription,
        updated_at: new Date().toISOString(),
      });
      return { subscribed: true, webPushActive: true };
    }

    const cleanToken = (data.token || '').trim();
    if (cleanToken) {
      deviceSubscriptions.set(cleanToken, {
        key: cleanToken,
        phone: cleanPhone,
        role,
        fcmToken: cleanToken,
        updated_at: new Date().toISOString(),
      });
      return { subscribed: true, webPushActive: false };
    }

    return { subscribed: false, webPushActive: false };
  }

  static async dispatchBackgroundPush(
    targetPhone: string,
    title: string,
    body: string,
    url: string = '/'
  ): Promise<void> {
    const cleanTarget = normalizePhone(targetPhone);
    const payload = JSON.stringify({
      title,
      body,
      url,
      icon: '/logo.png',
      badge: '/logo.png',
      timestamp: Date.now(),
    });

    const fcmTokens: string[] = [];
    const sendPromises: Promise<any>[] = [];

    deviceSubscriptions.forEach((sub, key) => {
      const matches =
        cleanTarget === 'all' ||
        (cleanTarget === 'owner' && (sub.role === 'owner' || sub.role === 'super_admin')) ||
        (cleanTarget && sub.phone === cleanTarget);

      if (!matches) return;

      // 1. Standard W3C Web Push (VAPID) — wakes locked phones & closed browsers natively!
      if (sub.subscription) {
        sendPromises.push(
          webpush.sendNotification(sub.subscription, payload).catch((err: any) => {
            if (err?.statusCode === 404 || err?.statusCode === 410) {
              deviceSubscriptions.delete(key);
            }
          })
        );
      }

      if (sub.fcmToken && !sub.fcmToken.startsWith('webpush_')) {
        fcmTokens.push(sub.fcmToken);
      }
    });

    await Promise.allSettled(sendPromises);

    // 2. Optional Legacy FCM fallback if FIREBASE_SERVER_KEY is configured
    const serverKey = process.env.FIREBASE_SERVER_KEY;
    if (serverKey && fcmTokens.length > 0) {
      try {
        await fetch('https://fcm.googleapis.com/fcm/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `key=${serverKey}`,
          },
          body: JSON.stringify({
            registration_ids: fcmTokens,
            notification: { title, body, icon: '/logo.png' },
            priority: 'high',
          }),
        });
      } catch {}
    }
  }

  static create(data: {
    type: ServerNotificationType;
    title: string;
    message: string;
    target_phone: string;
  }): ServerNotification {
    const item: ServerNotification = {
      id: `sn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: data.type || 'notice',
      title: data.title.trim(),
      message: data.message.trim(),
      target_phone: normalizePhone(data.target_phone) || 'all',
      created_at: readableDate(),
      read_by: [],
    };

    notificationsStore.unshift(item);
    if (notificationsStore.length > 200) {
      notificationsStore.length = 200;
    }

    const targetUrl =
      item.target_phone === 'owner'
        ? item.type === 'checkin'
          ? '/owner/checkins'
          : '/owner/dashboard'
        : '/student/dashboard';

    // Dispatch real background Web Push to locked phones & closed browsers
    this.dispatchBackgroundPush(item.target_phone, item.title, item.message, targetUrl).catch(
      () => {}
    );

    return item;
  }

  static listForUser(phone?: string, role?: string) {
    const cleanPhone = normalizePhone(phone);
    const isOwner = role === 'owner' || role === 'super_admin';
    const readerKey = cleanPhone || (isOwner ? 'owner' : 'guest');

    return notificationsStore
      .filter((n) => {
        if (isOwner) {
          return (
            n.target_phone === 'owner' ||
            n.target_phone === 'all' ||
            (cleanPhone && n.target_phone === cleanPhone)
          );
        }
        return n.target_phone === 'all' || (cleanPhone && n.target_phone === cleanPhone);
      })
      .map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        target_phone: n.target_phone,
        created_at: n.created_at,
        read: n.read_by.includes(readerKey),
      }));
  }

  static markAllRead(phone?: string, role?: string) {
    const cleanPhone = normalizePhone(phone);
    const isOwner = role === 'owner' || role === 'super_admin';
    const readerKey = cleanPhone || (isOwner ? 'owner' : 'guest');

    notificationsStore.forEach((n) => {
      const matches = isOwner
        ? n.target_phone === 'owner' ||
          n.target_phone === 'all' ||
          (cleanPhone && n.target_phone === cleanPhone)
        : n.target_phone === 'all' || (cleanPhone && n.target_phone === cleanPhone);
      if (matches && !n.read_by.includes(readerKey)) {
        n.read_by.push(readerKey);
      }
    });
    return { ok: true };
  }
}
