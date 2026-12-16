import { useEffect, useRef } from 'react';
import { useAuth } from '@/stores/auth';
import { usePrefs } from '@/stores/prefs';
import { fetchSavedFromServer, pushSavedToServer } from '@/lib/engage';

/**
 * Keeps saved tours the same on every phone the person signs in on.
 * On sign-in the phone's list and the server's list are merged (nothing is lost), then every later change is sent up.
 * Guests keep their saved tours on the phone only.
 */
export function SavedSync() {
  const status = useAuth((s) => s.status);
  const userId = useAuth((s) => s.user?.id);
  const saved = usePrefs((s) => s.saved);
  const hydrated = usePrefs((s) => s.hydrated);
  const ready = useRef<string | null>(null);

  useEffect(() => {
    if (status !== 'authed' || !userId || !hydrated) { ready.current = null; return; }
    if (ready.current === userId) return;
    let cancelled = false;
    (async () => {
      try {
        const server = await fetchSavedFromServer();
        if (cancelled) return;
        const local = usePrefs.getState().saved;
        const merged = [...new Set([...server, ...local])];
        usePrefs.setState({ saved: merged });
        ready.current = userId;
        if (merged.length !== server.length) await pushSavedToServer(merged);
      } catch {
        // Offline or server hiccup: try again next launch. Local saved tours still work.
      }
    })();
    return () => { cancelled = true; };
  }, [status, userId, hydrated]);

  useEffect(() => {
    if (ready.current !== userId || !userId) return;
    const t = setTimeout(() => { pushSavedToServer(saved).catch(() => {}); }, 1200);
    return () => clearTimeout(t);
  }, [saved, userId]);

  return null;
}
