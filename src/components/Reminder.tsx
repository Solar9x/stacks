'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { C, onStyles, prefs } from '../lib/feedback';
import { askPermission, getReminder, saveReminder, sendTest, syncReminders, timeLabel } from '../lib/reminders';
import type { Reminder } from '../lib/reminders';

const QUICK: [number, number][] = [[16, 0], [18, 0], [19, 30], [21, 0]];

// Streak-Erinnerung für die Einstellungen: Schalter, Uhrzeit und Test-Knopf.
// streak = aktuelle Serie (kommt in den Text der Nachricht)
export function ReminderRow({ streak }: { streak: number }) {
  const [r, setR] = useState<Reminder | null>(null);
  const [blocked, setBlocked] = useState(false); // Handy erlaubt keine Benachrichtigungen
  const off = prefs.dark ? '#4B5550' : '#B4B8BD'; // Farbe der Schalter im Aus-Zustand (wie in den Einstellungen)

  useEffect(() => { getReminder().then(setR); }, []);
  if (!r || Platform.OS === 'web') return null; // im Browser gibt es diese Benachrichtigungen nicht

  const apply = async (n: Reminder) => {
    setR(n);
    await saveReminder(n);
    await syncReminders(streak);
  };
  const toggle = async (on: boolean) => {
    if (on) {
      const ok = await askPermission();
      setBlocked(!ok);
      if (!ok) return;
    } else setBlocked(false);
    apply({ ...r, on });
  };
  const shift = (min: number) => {
    const t = (r.h * 60 + r.m + min + 1440) % 1440;
    apply({ ...r, h: Math.floor(t / 60), m: t % 60 });
  };

  return (
    <View>
      <View style={R.row}>
        <Ionicons name="notifications" size={24} color={C.green} />
        <View style={{ flex: 1 }}>
          <Text style={R.rn}>Streak-Erinnerung</Text>
          <Text style={R.rd}>Eine Nachricht, bevor deine Serie reißt</Text>
        </View>
        <Switch value={r.on} trackColor={{ false: off, true: C.green }} ios_backgroundColor={off} onValueChange={toggle} />
      </View>

      {blocked ? (
        <View style={R.warn}>
          <Ionicons name="alert-circle" size={22} color={C.coral} />
          <View style={{ flex: 1 }}>
            <Text style={R.warnT}>Benachrichtigungen sind für Divito ausgeschaltet.  Erlaube sie in den Einstellungen deines Handys.</Text>
            <Tap onPress={() => Linking.openSettings()} style={R.warnBtn}><Text style={R.warnBtnT}>Einstellungen öffnen</Text></Tap>
          </View>
        </View>
      ) : null}

      {r.on ? (
        <View style={R.card}>
          <Text style={R.cl}>UHRZEIT</Text>
          <View style={R.step}>
            <Tap onPress={() => shift(-15)} style={R.sq}><Ionicons name="remove" size={24} color={C.ink} /></Tap>
            <Text style={R.time}>{timeLabel(r)}</Text>
            <Tap onPress={() => shift(15)} style={R.sq}><Ionicons name="add" size={24} color={C.ink} /></Tap>
          </View>
          <View style={R.chips}>
            {QUICK.map(([h, m]) => {
              const on = r.h === h && r.m === m;
              return (
                <Tap key={h + ':' + m} onPress={() => apply({ ...r, h, m })} style={[R.chip, on && R.chipOn]}>
                  <Text style={[R.chipT, on && { color: C.onAccent }]}>{timeLabel({ h, m }).replace(' Uhr', '')}</Text>
                </Tap>
              );
            })}
          </View>
          <Tap onPress={() => sendTest()} style={R.test}><Text style={R.testT}>Test-Nachricht in 5 Sekunden</Text></Tap>
          <Text style={R.hint}>Die Erinnerung kommt nur an Tagen, an denen du die App noch nicht geöffnet hast.</Text>
        </View>
      ) : null}
    </View>
  );
}

const mkR = () => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  rn: { fontSize: 16, fontWeight: '800', color: C.ink },
  rd: { fontSize: 13, color: C.mute },
  warn: { flexDirection: 'row', gap: 10, backgroundColor: C.badBg, borderRadius: 18, padding: 14, marginTop: 10 },
  warnT: { color: C.ink, fontWeight: '700', fontSize: 14, lineHeight: 20 },
  warnBtn: { alignSelf: 'flex-start', backgroundColor: C.coral, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 14, marginTop: 10 },
  warnBtnT: { color: '#fff', fontWeight: '800', fontSize: 14 },
  card: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 10 },
  cl: { color: C.mute, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  step: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  sq: { width: 48, height: 48, borderRadius: 16, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  time: { color: C.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 99, backgroundColor: C.tile },
  chipOn: { backgroundColor: C.accent },
  chipT: { color: C.ink, fontWeight: '800', fontSize: 14 },
  test: { alignItems: 'center', backgroundColor: C.tile2, borderRadius: 14, paddingVertical: 12, marginTop: 14, borderBottomWidth: 3, borderBottomColor: C.tile3 },
  testT: { color: C.green, fontWeight: '800', fontSize: 15 },
  hint: { color: C.mute, fontSize: 12.5, lineHeight: 18, marginTop: 12 },
});
let R: any;
onStyles(() => { R = mkR(); });
