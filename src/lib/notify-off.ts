/** Says so when a reminder was asked for but the phone will not show it. */
import { Alert, Linking } from 'react-native';

import { notificationsOn } from '@/lib/reminders';

export function sayNotificationsOff(what: string): void {
  Alert.alert('Notifications are off', `Allow notifications for Daybloom in your phone settings to get ${what}.`, [
    { text: 'Not now', style: 'cancel' },
    { text: 'Open settings', onPress: () => Linking.openSettings().catch(() => {}) },
  ]);
}

/** After asking for permission: the alert, if it was refused. */
export async function checkNotifications(what: string): Promise<void> {
  if (!(await notificationsOn())) sayNotificationsOff(what);
}
