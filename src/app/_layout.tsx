import '../../global.css';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { View } from 'react-native';
import AppScreen from '../components/AppScreen';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const path = usePathname();
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);
  if (path.startsWith('/auth')) return <Stack screenOptions={{ headerShown: false }} />;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <AppScreen />
      </View>
      <View style={{ height: 0, overflow: 'hidden' }} pointerEvents="none">
        <Stack screenOptions={{ headerShown: false }} />
      </View>
    </View>
  );
}
