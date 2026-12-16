import { useState } from 'react';
import { View } from 'react-native';
import { Gift } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { useBootstrap } from '@/hooks/useBootstrap';
import { api } from '@/lib/api';
import { giftSplit, useGiftCode } from '@/stores/giftCode';
import { colors, radius } from '@/theme';

/** "Have a gift card?" box. Gift cards are bought on giditour.com; here they can only be spent. */
export function GiftCodeBox({ totalGbp }: { totalGbp: number }) {
  const { money } = useBootstrap();
  const { code, balanceGbp, set, clear } = useGiftCode();
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const check = async () => {
    if (!input.trim() || checking) return;
    setChecking(true);
    setError('');
    try {
      const r = await api<{ valid: boolean; balanceGbp?: number; error?: string }>('/api/gift-cards/check', { body: { code: input } });
      if (!r.valid || r.balanceGbp === undefined) { setError(r.error ?? 'That code did not work.'); return; }
      set(input.trim(), r.balanceGbp);
    } catch {
      setError('Could not check that code. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const split = giftSplit(totalGbp, balanceGbp);

  return (
    <View style={{ backgroundColor: colors.white, borderRadius: radius.xl, padding: 18, marginTop: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: code ? 8 : 12 }}>
        <Gift size={18} color={colors.greenDeep} />
        <Text v="bodyStrong">{code ? 'Gift card applied' : 'Have a gift card?'}</Text>
      </View>
      {code ? (
        <View>
          <Text v="small" color={colors.muted}>{code}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <Text v="body" color={colors.muted}>Gift card</Text>
            <Text v="bodyStrong" color={colors.green}>−{money(split.use)}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
            <Text v="bodyStrong">To pay</Text>
            <Text v="bodyStrong">{split.pay === 0 ? 'Nothing' : money(split.pay)}</Text>
          </View>
          <Button title="Remove gift card" variant="ghost" size="sm" full={false} onPress={() => { clear(); setInput(''); }} />
        </View>
      ) : (
        <View>
          <Input label="Gift card code" value={input} onChangeText={setInput} autoCapitalize="characters" autoCorrect={false} error={error || undefined} placeholder="GIDI-XX-XXXX-XXXX" />
          <Button title="Apply" loading={checking} disabled={!input.trim()} onPress={check} />
        </View>
      )}
    </View>
  );
}
