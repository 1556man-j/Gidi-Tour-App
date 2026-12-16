import { useEffect, useState } from 'react';
import { Switch, View } from 'react-native';
import { Bell } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { toast } from '@/components/ui/Toast';
import { getOffersPref, setOffersPref } from '@/lib/push';
import { colors } from '@/theme';

/** Opt-in switch for occasional offer and news notifications. Trip, chat and booking alerts are always on. */
export function OffersRow() {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { getOffersPref().then((p) => setOn(p.on)); }, []);

  const change = async (next: boolean) => {
    setBusy(true);
    const ok = await setOffersPref(next);
    setBusy(false);
    if (ok) setOn(next);
    else toast.error('Turn on notifications for Gidi Tour in your phone settings first.');
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12 }}>
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Bell size={18} color={colors.greenDeep} />
      </View>
      <View style={{ flex: 1 }}>
        <Text v="bodyStrong">Offers and news</Text>
        <Text v="small" color={colors.muted}>Occasional updates about new tours</Text>
      </View>
      <Switch value={on} disabled={busy} onValueChange={change} trackColor={{ true: colors.green }} />
    </View>
  );
}
