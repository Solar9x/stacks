import { View } from 'react-native';
import { Text } from './Extras';
import { C } from '../lib/feedback';
import { openPnl } from '../lib/chartTrades';
import { money, pct } from '../lib/format';
import type { ChartLevels } from '../lib/chartSeries';

export function ChartPnl({ levels, price, currency }: { levels: ChartLevels | null | undefined; price: number; currency: string }) {
  const pnl = openPnl(levels?.quantity, levels?.avg, price);
  if (!pnl) return null;
  const up = pnl.amount >= 0;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 8, left: 8, zIndex: 3, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingVertical: 6, paddingHorizontal: 10 }}>
      <Text style={{ color: C.mute, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 }}>P&L</Text>
      <Text style={{ color: up ? C.mint : C.coral, fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{money(pnl.amount, currency, { sign: true })} · {pct(pnl.pct)}</Text>
    </View>
  );
}
