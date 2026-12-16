import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { api } from './api';
import { env } from './env';
import { secure } from './storage';

const TOKEN_KEY = 'gidi.pushToken';

// While the app is open, still show the notification as a banner.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Asks permission (once) and tells our server which phone to notify. Safe to call any time; it never throws. */
export async function registerForPush(): Promise<void> {
  try {
    if (env.mock || Platform.OS === 'web') return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Gidi Tour',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#5C9B19',
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return;

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? (Constants as any).easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    if (!token) return;

    await api('/api/mobile/push-token', { method: 'POST', body: { token, platform: Platform.OS } });
    await secure.set(TOKEN_KEY, token);
  } catch {
    // Simulators, denied permission, or no network: the app works fine without notifications.
  }
}

/** Called on sign-out, while the sign-in token still exists, so the next person on this phone isn't notified. */
export async function unregisterPush(): Promise<void> {
  try {
    const token = await secure.get(TOKEN_KEY);
    if (!token) return;
    await api('/api/mobile/push-token', { method: 'DELETE', body: { token } });
    await secure.remove(TOKEN_KEY);
  } catch {}
}

/** Opens the right screen when a notification is tapped. */
export function openFromNotification(data: Record<string, unknown> | undefined) {
  const type = data?.type;
  const id = typeof data?.id === 'string' ? data.id : '';
  if (type === 'chat' && id) router.push(`/messages/${id}` as never);
  else if (type === 'booking' && id) router.push(`/account/bookings/${id}` as never);
  else if (type === 'trip') router.push('/account/trip' as never);
  else if (type === 'tour' && typeof data?.slug === 'string') router.push(`/tours/${data.slug}` as never);
  else if (type === 'guide-approved') router.push('/' as never);
}

/** "Offers and news" is opt-in. These read and change it for this phone. */
export async function getOffersPref(): Promise<{ hasToken: boolean; on: boolean }> {
  try {
    const token = await secure.get(TOKEN_KEY);
    if (!token) return { hasToken: false, on: false };
    const r = await api<{ marketing: boolean }>(`/api/mobile/push-token?token=${encodeURIComponent(token)}`);
    return { hasToken: true, on: r.marketing };
  } catch {
    return { hasToken: false, on: false };
  }
}

export async function setOffersPref(on: boolean): Promise<boolean> {
  try {
    let token = await secure.get(TOKEN_KEY);
    if (!token) { await registerForPush(); token = await secure.get(TOKEN_KEY); }
    if (!token) return false; // notifications not allowed on this phone
    await api('/api/mobile/push-token', { method: 'PATCH', body: { token, marketing: on } });
    return true;
  } catch {
    return false;
  }
}
