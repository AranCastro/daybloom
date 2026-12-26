/**
 * App entry. Starts Expo Router as usual and registers the background handler
 * that draws the Android home-screen widgets and handles taps on them.
 */
import 'expo-router/entry';

import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { AppRegistry, Platform } from 'react-native';
import { registerWidgetConfigurationScreen, registerWidgetTaskHandler } from 'react-native-android-widget';

import { ScreenSaver } from '@/components/desk/screen-saver';
import { handleNotificationAction, NOTIFICATION_TASK } from '@/lib/notification-checkin';
import { notifyNudgeReady } from '@/lib/reminders';
import { flushState, onNudgeReady } from '@/lib/store';
import { WidgetConfigurationScreen } from '@/widgets/configure';
import { refreshWidgets } from '@/widgets/sync';
import { widgetTaskHandler } from '@/widgets/task-handler';

// A nudge can become ready from the app or from a home-screen widget check-in.
onNudgeReady((name) => void notifyNudgeReady(name));

if (Platform.OS === 'android') {
  // Mood buttons on the daily reminder and Done on routine reminders, without opening the app.
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(NOTIFICATION_TASK, async ({ data }) => {
    if (data && 'actionIdentifier' in data) {
      const r = data as unknown as { actionIdentifier: string; notification?: { date?: number; request?: { identifier?: string } } };
      if (await handleNotificationAction(r.actionIdentifier, r.notification?.request?.identifier, r.notification?.date)) await refreshWidgets().catch(() => undefined);
      // Write the check-in before the background task returns and the process may be reclaimed.
      flushState();
    }
  });
  void Notifications.registerTaskAsync(NOTIFICATION_TASK).catch(() => undefined);

  // The desk clock as the phone's screen saver, started by modules/daybloom-standby.
  AppRegistry.registerComponent('DaybloomStandby', () => ScreenSaver);

  registerWidgetTaskHandler(widgetTaskHandler);
  // Touch and hold a widget → Configure: theme and transparency.
  registerWidgetConfigurationScreen(WidgetConfigurationScreen);
}
