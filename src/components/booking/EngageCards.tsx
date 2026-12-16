import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { toast } from '@/components/ui/Toast';
import { fetchCancelRequest, fetchMyReviews, sendCancelRequest, sendReview } from '@/lib/engage';
import { colors, radius, shadow } from '@/theme';
import type { TourBooking } from '@/lib/types';

const box = [{ backgroundColor: colors.white, borderRadius: radius.lg, padding: 18, marginBottom: 14 }, shadow.card] as const;

/** Before the trip: ask to cancel. This sends a request to the team. It does not refund anything by itself. */
export function CancelCard({ booking }: { booking: TourBooking }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const existing = useQuery({ queryKey: ['entry', booking._id, 'cancel'], queryFn: () => fetchCancelRequest(booking._id) });
  const send = useMutation({
    mutationFn: () => sendCancelRequest(booking._id, reason.trim()),
    onSuccess: () => { toast.success('Request sent. We’ll reply within 2 working days.'); setOpen(false); qc.invalidateQueries({ queryKey: ['entry', booking._id, 'cancel'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  const r = existing.data;
  return (
    <View style={box as never}>
      <Text v="bodyStrong">Need to cancel?</Text>
      {r ? (
        <Text v="small" color={colors.muted} style={{ marginTop: 4 }}>
          {r.status === 'open' ? 'Your cancellation request is with our team. We’ll email you.' : r.status === 'approved' ? 'Your cancellation was approved. Any refund follows our refund policy.' : 'Your cancellation request was not approved. Contact us if you have questions.'}
        </Text>
      ) : open ? (
        <View style={{ marginTop: 10, gap: 12 }}>
          <Input label="Reason (optional)" value={reason} onChangeText={setReason} multiline />
          <Button title="Send cancellation request" loading={send.isPending} onPress={() => send.mutate()} />
          <Button title="Never mind" variant="outline" onPress={() => setOpen(false)} />
        </View>
      ) : (
        <>
          <Text v="small" color={colors.muted} style={{ marginTop: 4, marginBottom: 12 }}>Send us a request and our team will review it under the cancellation and refund policy.</Text>
          <Button title="Request cancellation" variant="outline" size="md" onPress={() => setOpen(true)} />
        </>
      )}
    </View>
  );
}

function Stars({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable key={i} disabled={!onChange} onPress={() => onChange?.(i)} hitSlop={6} accessibilityLabel={`${i} star${i > 1 ? 's' : ''}`}>
          <Star size={28} color={colors.orange} fill={i <= value ? colors.orange : 'transparent'} />
        </Pressable>
      ))}
    </View>
  );
}

/** After the trip: rate each tour. Reviews are checked by our team before they appear publicly. */
export function TripReviews({ booking }: { booking: TourBooking }) {
  const qc = useQueryClient();
  const mine = useQuery({ queryKey: ['entry', booking._id, 'reviews'], queryFn: () => fetchMyReviews(booking._id) });
  const [draft, setDraft] = useState<Record<string, { rating: number; comment: string }>>({});
  const send = useMutation({
    mutationFn: (tourId: string) => sendReview(booking._id, { tourId, ...draft[tourId] }),
    onSuccess: () => { toast.success('Thank you! Your review will appear once approved.'); qc.invalidateQueries({ queryKey: ['entry', booking._id, 'reviews'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <View style={box as never}>
      <Text v="bodyStrong">How was your trip?</Text>
      {booking.tours.map((t) => {
        const done = mine.data?.find((r) => r.tourId === t.id);
        const d = draft[t.id] ?? { rating: 0, comment: '' };
        return (
          <View key={t.id} style={{ marginTop: 14, gap: 10 }}>
            <Text v="small" color={colors.muted}>{t.title}</Text>
            {done ? (
              <>
                <Stars value={done.rating} />
                <Text v="small" color={colors.muted}>{done.status === 'approved' ? 'Published. Thank you!' : done.status === 'rejected' ? 'Not published.' : 'Thanks! Waiting for approval.'}</Text>
              </>
            ) : (
              <>
                <Stars value={d.rating} onChange={(n) => setDraft((x) => ({ ...x, [t.id]: { ...d, rating: n } }))} />
                <Input label="Your review (optional)" value={d.comment} multiline onChangeText={(c) => setDraft((x) => ({ ...x, [t.id]: { ...d, comment: c } }))} />
                <Button title="Submit review" size="md" disabled={!d.rating} loading={send.isPending && send.variables === t.id} onPress={() => send.mutate(t.id)} />
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}
