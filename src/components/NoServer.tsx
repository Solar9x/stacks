'use no memo';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { Btn } from './ui';
import { C } from '../lib/feedback';

// Im Lokal-Modus (ohne Konto und Server) gibt es keine echten Kurse. Hier steht, was man stattdessen tun kann.
export function NoServer({ onDepot }: { onDepot: () => void }) {
  return (
    <View style={{ paddingTop: 40, paddingHorizontal: 8, alignItems: 'center' }}>
      <Ionicons name="cloud-offline" size={56} color={C.mute} />
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.ink, textAlign: 'center', marginTop: 14 }}>Echte Kurse brauchen ein Konto</Text>
      <Text style={{ fontSize: 15, color: C.mute, textAlign: 'center', marginTop: 8, lineHeight: 21 }}>Hier läuft divito ohne Konto und ohne Server. Üben kannst du im Depot mit den Szenarien und simulierten Kursen.</Text>
      <View style={{ alignSelf: 'stretch' }}><Btn t="Zum Depot" icon="pie-chart" go={onDepot} /></View>
    </View>
  );
}
