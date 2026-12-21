/**
 * Servicio de notificaciones del navegador / PWA para avisar a los jugadores
 * cada vez que alguien registra una nueva actividad en LA ODISEA.
 */

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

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
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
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
    // Algunos navegadores bloquean Notification directa fuera de SW
  }
}
