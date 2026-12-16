import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 1000 * 60 * 5, gcTime: 1000 * 60 * 60 * 24 * 7, retry: 1, refetchOnWindowFocus: false } },
});

/** Only public content (tours, destinations, stories, store) is saved on the phone for offline use. */
export const isOfflineSafe = (q: { queryKey: readonly unknown[]; state: { status: string } }) =>
  q.state.status === 'success' && !PRIVATE.has(String(q.queryKey[0])) && !String(q.queryKey[0]).startsWith('saved-sync');

// Data that belongs to the signed-in person. It must never be shown to someone else.
const PRIVATE = new Set(['bootstrap', 'entries', 'entry', 'booking-status', 'order-detail', 'order-status', 'chats', 'chat', 'guide']);
const isPrivate = (q: { queryKey: readonly unknown[] }) => PRIVATE.has(String(q.queryKey[0]));

/** Throws away everything cached for the previous person, so the next screen loads fresh data. */
export function dropPrivateData() {
  queryClient.cancelQueries({ predicate: isPrivate });
  queryClient.removeQueries({ predicate: isPrivate });
}
