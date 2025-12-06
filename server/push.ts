import webpush from 'web-push';
import { storage } from './storage';

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    VAPID_SUBJECT,
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY
  );
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  actions?: { action: string; title: string }[];
}

export async function sendPushNotification(userId: string, payload: PushPayload): Promise<void> {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    console.log('VAPID keys not configured, skipping push notification');
    return;
  }

  const subscriptions = await storage.getPushSubscriptions(userId);
  
  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        JSON.stringify(payload)
      );
    } catch (error: any) {
      if (error.statusCode === 410 || error.statusCode === 404) {
        // Subscription expired or invalid, remove it
        await storage.deletePushSubscription(sub.endpoint);
      } else {
        console.error('Push notification error:', error);
      }
    }
  }
}

export async function sendNewMessageNotification(
  receiverId: string,
  senderName: string,
  messagePreview: string
): Promise<void> {
  await sendPushNotification(receiverId, {
    title: `New message from ${senderName}`,
    body: messagePreview.length > 100 ? messagePreview.substring(0, 100) + '...' : messagePreview,
    url: '/chat',
    tag: 'new-message',
  });
}

export async function sendConnectionRequestNotification(
  receiverId: string,
  requesterName: string
): Promise<void> {
  await sendPushNotification(receiverId, {
    title: 'New Connection Request',
    body: `${requesterName} wants to connect with you`,
    url: '/',
    tag: 'connection-request',
  });
}

export async function sendConnectionAcceptedNotification(
  requesterId: string,
  accepterName: string
): Promise<void> {
  await sendPushNotification(requesterId, {
    title: 'Connection Accepted!',
    body: `${accepterName} accepted your connection request`,
    url: '/chat',
    tag: 'connection-accepted',
  });
}

export function getVapidPublicKey(): string | undefined {
  return VAPID_PUBLIC_KEY;
}
