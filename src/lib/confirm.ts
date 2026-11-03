import { Alert, Platform } from 'react-native';

// Alert.alert has no effect in the browser build, so the web uses the native browser dialogs.
export function confirm(title: string, message: string, ok = 'OK', destructive = false): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(globalThis.confirm?.(title + '\n\n' + message) ?? false);
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: 'Abbrechen', style: 'cancel', onPress: () => resolve(false) },
      { text: ok, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) }),
  );
}

export function inform(title: string, message: string) {
  if (Platform.OS === 'web') globalThis.alert?.(title + '\n\n' + message);
  else Alert.alert(title, message);
}
