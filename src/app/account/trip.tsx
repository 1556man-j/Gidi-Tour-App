import { Linking, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import Animated from 'react-native-reanimated';
import { CalendarDays, MapPin, MessageCircle, Plane, Users } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Header } from '@/components/ui/Header';
import { Reveal } from '@/components/ui/Reveal';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { toast } from '@/components/ui/Toast';
import { openBookingChat } from '@/lib/chat';
import { formatDate } from '@/lib/format';
import { fetchAccountEntries } from '@/lib/services';
import { useAuth } from '@/stores/auth';
import { colors, fonts, radius, shadow } from '@/theme';
import type { TourBooking } from '@/lib/types';

const DAY = 86400000;
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** My Trip: the next paid trip with a countdown, and the quickest things to do before it. */
export default function MyTrip() {
  const status = useAuth((s) => s.status);
  const uid = useAuth((s) => s.user?.id ?? null);
  const q = useQuery({ queryKey: ['entries', uid], queryFn: fetchAccountEntries, enabled: status === 'authed' });
  const chat = useMutation({
    mutationFn: (id: string) => openBookingChat(id),
    onSuccess: (c) => router.push(`/messages/${c.id}` as never),
    onError: (e) => toast.error((e as Error).message),
  });
  if (status === 'guest') return <Redirect href={{ pathname: '/login', params: { redirectTo: '/account/trip' } }} />;

  const trips = (q.data ?? []).filter((e): e is TourBooking => e.kind === 'tour' && e.paymentStatus === 'paid' && !!e.startDate);
  const today = startOfToday();
  const lastDay = (t: TourBooking) => new Date(t.endDate || t.startDate!).getTime();
  const upcoming = trips.filter((t) => lastDay(t) >= today)
    .sort((a, b) => +new Date(a.startDate!) - +new Date(b.startDate!));
  const next = upcoming[0];
  const past = trips.filter((t) => !upcoming.includes(t)).sort((a, b) => +new Date(b.startDate!) - +new Date(a.startDate!));

  const daysTo = next ? Math.round((new Date(next.startDate!).getTime() - today) / DAY) : 0;
  const underway = !!next && daysTo <= 0;
  const countdown = underway ? 'Happening now' : daysTo === 1 ? 'Tomorrow' : `${daysTo} days to go`;
  const place = next?.destination || next?.tours[0]?.title;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Header title="My next trip" />
      <Animated.ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 14 }}>
        {q.isLoading ? <><Skeleton h={220} r={28} /><Skeleton h={120} r={24} /></> : !next ? (
          <EmptyState icon={<Plane size={40} color={colors.green} />} title="No upcoming trip yet" body="Once you book and pay for a tour, your countdown and trip details show up here." action="Browse tours" onAction={() => router.replace('/tours')} />
        ) : (
          <>
            <Reveal>
              <View style={[{ backgroundColor: colors.forest, borderRadius: radius.xl, padding: 24 }, shadow.float]}>
                <Text v="caption" color={colors.orange}>{countdown.toUpperCase()}</Text>
                <Text style={{ fontFamily: fonts.bold, fontSize: 30, letterSpacing: -1, color: colors.white, marginTop: 8 }}>{place}</Text>
                <View style={{ gap: 10, marginTop: 18 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <CalendarDays size={18} color={colors.orange} />
                    <Text v="body" color="rgba(255,255,255,0.85)">{formatDate(next.startDate!)}{next.endDate && next.endDate !== next.startDate ? ` – ${formatDate(next.endDate)}` : ''}</Text>
                  </View>
                  {next.travelers ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Users size={18} color={colors.orange} />
                      <Text v="body" color="rgba(255,255,255,0.85)">{next.travelers} traveller{next.travelers > 1 ? 's' : ''}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </Reveal>
            <Reveal index={1}>
              <View style={[{ backgroundColor: colors.white, borderRadius: radius.lg, padding: 18, gap: 10 }, shadow.card]}>
                <Text v="caption" color={colors.green}>TOURS ON THIS TRIP</Text>
                {next.tours.map((t) => <Text key={t.id} v="bodyStrong">{t.title}</Text>)}
              </View>
            </Reveal>
            <Reveal index={2}>
              <View style={{ gap: 10 }}>
                <Button title="Message your guide" icon={<MessageCircle size={18} color={colors.white} />} loading={chat.isPending} onPress={() => chat.mutate(next._id)} />
                <Button title="See it on the map" variant="soft" icon={<MapPin size={18} color={colors.greenDeep} />} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place ?? '')}`)} />
                <Button title="Booking details" variant="outline" onPress={() => router.push(`/account/bookings/${next._id}` as never)} />
              </View>
            </Reveal>
            {upcoming.length > 1 ? (
              <Reveal index={3}>
                <Text v="caption" color={colors.muted} style={{ marginTop: 8 }}>ALSO COMING UP</Text>
                {upcoming.slice(1).map((t) => (
                  <Button key={t._id} title={`${t.destination || t.tours[0]?.title} · ${formatDate(t.startDate!)}`} variant="outline" size="md" style={{ marginTop: 8 }} onPress={() => router.push(`/account/bookings/${t._id}` as never)} />
                ))}
              </Reveal>
            ) : null}
          </>
        )}
        {past.length ? (
          <Reveal index={4}>
            <Text v="caption" color={colors.muted} style={{ marginTop: 14 }}>PAST TRIPS · TAP TO REVIEW</Text>
            {past.map((t) => (
              <Button key={t._id} title={`${t.destination || t.tours[0]?.title} · ${formatDate(t.startDate!)}`} variant="soft" size="md" style={{ marginTop: 8 }} onPress={() => router.push(`/account/bookings/${t._id}` as never)} />
            ))}
          </Reveal>
        ) : null}
      </Animated.ScrollView>
    </View>
  );
}
