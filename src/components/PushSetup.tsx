import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { useAuth } from '@/stores/auth';
import { openFromNotification, registerForPush } from '@/lib/push';

/** Registers this phone for notifications after sign-in, and opens the right screen when one is tapped. */
export function PushSetup() {
  const status = useAuth((s) => s.status);
  const userId = useAuth((s) => s.user?.id);

  useEffect(() => {
    if (status === 'authed' && userId) registerForPush();
  }, [status, userId]);

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => openFromNotification(r.notification.request.content.data));
    // The app was closed and a notification opened it.
    Notifications.getLastNotificationResponseAsync().then((r) => { if (r) openFromNotification(r.notification.request.content.data); }).catch(() => {});
    return () => sub.remove();
  }, []);

  return null;
}
