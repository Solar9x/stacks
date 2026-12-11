'use no memo';
import { Modal, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { C, onStyles } from '../lib/feedback';

const mmss = (ms: number) => { const s = Math.ceil(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

// Fenster "Keine Leben mehr": Ohne Leben gibt es keine neue Lektion. Alle 15 Minuten kommt ein Leben zurück.
export function NoHearts({ show, ms, onClose, onDepot }: { show: boolean; ms: number; onClose: () => void; onDepot?: () => void }) {
  return (
    <Modal visible={show} transparent animationType="fade" onRequestClose={onClose}>
      <View style={H.center}>
        <View style={H.pop}>
          <View style={H.ic}><Ionicons name="heart-dislike" size={44} color="#fff" /></View>
          <Text style={H.h}>Keine Leben mehr</Text>
          <Text style={H.p}>Fehler kosten ein Leben. Ohne Leben gibt es keine neue Lektion. Das nächste Leben kommt in</Text>
          <Text style={H.time}>{mmss(ms)}</Text>
          <Text style={H.p}>Tipp: Übe so lange im Depot. Dort brauchst du keine Leben.</Text>
          {onDepot ? <Tap onPress={onDepot} style={H.btn}><Text style={H.btnT}>Zum Depot</Text></Tap> : null}
          <Tap onPress={onClose} style={[H.btn, H.alt]}><Text style={[H.btnT, { color: C.green }]}>Okay</Text></Tap>
        </View>
      </View>
    </Modal>
  );
}

const mkH = () => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: 24 },
  pop: { width: '100%', backgroundColor: C.card, borderRadius: 30, padding: 22, alignItems: 'center' },
  ic: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#EF5A45', alignItems: 'center', justifyContent: 'center', marginTop: -66, borderWidth: 6, borderColor: C.card },
  h: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.6, marginTop: 14 },
  p: { color: C.mute, fontSize: 15.5, lineHeight: 22, textAlign: 'center', marginTop: 8 },
  time: { color: C.ink, fontSize: 44, fontWeight: '900', letterSpacing: -1.5, marginTop: 6 },
  btn: { alignSelf: 'stretch', backgroundColor: C.deep, borderRadius: 18, paddingVertical: 15, alignItems: 'center', marginTop: 14, borderBottomWidth: 4, borderBottomColor: C.dark },
  alt: { backgroundColor: C.tile2, borderBottomColor: C.tile3 },
  btnT: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
let H: any;
onStyles(() => { H = mkH(); });
