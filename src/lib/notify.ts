import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, SchedulableTriggerInputTypes } from 'expo-notifications';

const ID = 'divito-streak-daily';
const OLD_ID = 'stacks-streak-daily'; // alter Name der App, wird mit abgemeldet, damit keine doppelte Erinnerung kommt
const CHANNEL = 'streak';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function ready() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Streak-Erinnerung',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  let status = cur.status;
  if (status !== 'granted') {
    const ask = await Notifications.requestPermissionsAsync();
    status = ask.status;
  }
  return status === 'granted';
}

export async function enableStreakReminder() {
  const ok = await ready();
  if (!ok) return false;
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
  await Notifications.cancelScheduledNotificationAsync(OLD_ID).catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: {
      title: 'Deine Serie wartet',
      body: 'Kurze Lektion heute, Streak bleibt. Geld kann man lernen.',
      sound: true,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      hour: 19,
      minute: 0,
      channelId: Platform.OS === 'android' ? CHANNEL : undefined,
    },
  });
  return true;
}

export async function disableStreakReminder() {
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
  await Notifications.cancelScheduledNotificationAsync(OLD_ID).catch(() => {});
}
