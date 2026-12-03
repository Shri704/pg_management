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
  token: string;
  phone: string;
  role: string;
  updated_at: string;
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
  static subscribeDevice(token: string, phone: string, role: string): { subscribed: boolean } {
    const cleanToken = (token || '').trim();
    if (!cleanToken) return { subscribed: false };
    deviceSubscriptions.set(cleanToken, {
      token: cleanToken,
      phone: normalizePhone(phone),
      role: role || 'tenant',
      updated_at: new Date().toISOString(),
    });
    return { subscribed: true };
  }

  static async sendFcmPush(targetPhone: string, title: string, body: string): Promise<void> {
    const serverKey = process.env.FIREBASE_SERVER_KEY;
    if (!serverKey) return;

    const cleanTarget = normalizePhone(targetPhone);
    const matchingTokens: string[] = [];

    deviceSubscriptions.forEach((sub) => {
      if (
        cleanTarget === 'all' ||
        (cleanTarget === 'owner' && (sub.role === 'owner' || sub.role === 'super_admin')) ||
        (cleanTarget && sub.phone === cleanTarget)
      ) {
        if (!sub.token.startsWith('webpush_')) {
          matchingTokens.push(sub.token);
        }
      }
    });

    if (matchingTokens.length === 0) return;

    try {
      await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `key=${serverKey}`,
        },
        body: JSON.stringify({
          registration_ids: matchingTokens,
          notification: {
            title,
            body,
            icon: '/logo.png',
          },
          priority: 'high',
        }),
      });
    } catch (err) {
      console.warn('FCM dispatch warning:', err);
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

    // Fire FCM push asynchronously (non-blocking)
    this.sendFcmPush(item.target_phone, item.title, item.message).catch(() => {});
    return item;
  }

  static listForUser(phone?: string, role?: string) {
    const cleanPhone = normalizePhone(phone);
    const isOwner = role === 'owner' || role === 'super_admin';
    const readerKey = cleanPhone || (isOwner ? 'owner' : 'guest');

    return notificationsStore
      .filter((n) => {
        if (isOwner) {
          return n.target_phone === 'owner' || n.target_phone === 'all' || (cleanPhone && n.target_phone === cleanPhone);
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
        ? n.target_phone === 'owner' || n.target_phone === 'all' || (cleanPhone && n.target_phone === cleanPhone)
        : n.target_phone === 'all' || (cleanPhone && n.target_phone === cleanPhone);
      if (matches && !n.read_by.includes(readerKey)) {
        n.read_by.push(readerKey);
      }
    });
    return { ok: true };
  }
}
