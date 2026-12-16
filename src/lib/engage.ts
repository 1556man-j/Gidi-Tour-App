/** Round 4 and 5 calls: synced saved tours, cancellation requests, reviews and crash reports. */
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { api } from './api';
import { env } from './env';

export interface CancelRequestInfo { status: 'open' | 'approved' | 'declined'; createdAt: string }
export interface MyReview { tourId: string; rating: number; comment?: string; status: 'pending' | 'approved' | 'rejected' }

export async function fetchSavedFromServer(): Promise<string[]> {
  if (env.mock) return [];
  return (await api<{ saved: string[] }>('/api/mobile/saved')).saved;
}
export async function pushSavedToServer(saved: string[]): Promise<void> {
  if (env.mock) return;
  await api('/api/mobile/saved', { method: 'PUT', body: { saved } });
}

export async function fetchCancelRequest(bookingId: string): Promise<CancelRequestInfo | null> {
  if (env.mock) return null;
  return (await api<{ request: CancelRequestInfo | null }>(`/api/mobile/bookings/${bookingId}/cancel-request`)).request;
}
export async function sendCancelRequest(bookingId: string, reason: string): Promise<void> {
  if (env.mock) return;
  await api(`/api/mobile/bookings/${bookingId}/cancel-request`, { body: { reason } });
}

export async function fetchMyReviews(bookingId: string): Promise<MyReview[]> {
  if (env.mock) return [];
  return (await api<{ reviews: MyReview[] }>(`/api/mobile/bookings/${bookingId}/review`)).reviews;
}
export async function sendReview(bookingId: string, p: { tourId: string; rating: number; comment: string }): Promise<void> {
  if (env.mock) return;
  await api(`/api/mobile/bookings/${bookingId}/review`, { body: p });
}

/** Fire-and-forget. A crash report must never cause another crash. */
export function reportCrash(error: unknown, screen?: string) {
  try {
    if (env.mock) return;
    const e = error as Error | undefined;
    api('/api/mobile/crash', {
      body: {
        message: String(e?.message ?? error ?? 'Unknown error'),
        stack: e?.stack,
        screen,
        platform: `${Platform.OS} ${Platform.Version}`,
        appVersion: Constants.expoConfig?.version ?? '',
      },
    }).catch(() => {});
  } catch {}
}
