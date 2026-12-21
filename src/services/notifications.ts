/**
 * Servicio de notificaciones Web Push (segundo plano / celular bloqueado) + avisos locales.
 */

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export interface StoredPushSubscription {
  endpoint: string;
  player_id: string;
  p256dh: string;
  auth: string;
}

export function getVapidPublicKey(): string | null {
  const key = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim();
  return key && key.length > 0 ? key : null;
}

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Registra este dispositivo en el PushManager del navegador/PWA usando la clave pública VAPID
 * y devuelve las credenciales listas para guardar en public.push_subscriptions (Supabase).
 */
export async function subscribeDeviceToWebPush(
  playerId: string
): Promise<StoredPushSubscription | null> {
  const vapidPublicKey = getVapidPublicKey();
  if (!vapidPublicKey) return null;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return null;
  }
  if (Notification.permission !== 'granted') return null;

  try {
    // Asegurar registro del Service Worker
    let registration = await navigator.serviceWorker.getRegistration();
    if (!registration) {
      registration = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
    }
    const readyReg = await navigator.serviceWorker.ready;

    let sub = await readyReg.pushManager.getSubscription();
    if (!sub) {
      sub = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }

    const json = sub.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return null;
    }

    return {
      endpoint: json.endpoint,
      player_id: playerId,
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
    };
  } catch {
    return null;
  }
}

export async function sendLocalPushNotification(params: {
  title: string;
  body: string;
  tag?: string;
}): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const iconUrl = `${import.meta.env.BASE_URL}icons/icon-192.png`;
  const options: NotificationOptions = {
    body: params.body,
    icon: iconUrl,
    badge: iconUrl,
    tag: params.tag ?? `odisea-${Date.now()}`,
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(params.title, options);
        return;
      }
    }
    new Notification(params.title, options);
  } catch {
    // Silencioso si el navegador bloquea Notification fuera de SW
  }
}
