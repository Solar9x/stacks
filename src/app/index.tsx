'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { Nunito_600SemiBold, Nunito_800ExtraBold, Nunito_900Black, useFonts } from '@expo-google-fonts/nunito';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StatusBar, View } from 'react-native';
import MainApp from '../components/MainApp';
import Onboarding from '../components/Onboarding';
import { C, prefs, themeBus } from '../lib/feedback';
import { useProfile } from '../lib/store';

// Im Browser bleibt die App im Handy-Format (höchstens 480 Pixel breit) und steht in der Mitte
const Frame = ({ children }: any) =>
Platform.OS === 'web' ? (
<View style={{ flex: 1, alignItems: 'center', backgroundColor: C.tile }}>
<View style={{ flex: 1, width: '100%', maxWidth: 480, backgroundColor: C.bg }}>{children}</View>
</View>
) : (
<>{children}</>
);

export default function Index() {
const [fontsOk] = useFonts({ Nunito_600SemiBold, Nunito_800ExtraBold, Nunito_900Black });
const { profile, update, reward, reset } = useProfile();
const [, tick] = useState(0);
useEffect(() => {
const f = () => tick((n) => n + 1);
themeBus.add(f);
return () => { themeBus.delete(f); };
}, []);
const bar = <StatusBar barStyle={prefs.dark ? 'light-content' : 'dark-content'} />;

if (!fontsOk || !profile) {
return (
<View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
{bar}
<ActivityIndicator color={C.green} />
</View>
);
}
if (!profile.onboarded) {
return <Frame>{bar}<Onboarding onDone={(level) => update({ onboarded: true, level })} /></Frame>;
}
return <Frame>{bar}<MainApp level={profile.level} P={profile} upd={update} reward={reward} reset={reset} /></Frame>;
}
