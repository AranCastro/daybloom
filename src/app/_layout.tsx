import { Fraunces_400Regular_Italic, Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import { Manrope_400Regular, Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, AppState as RNAppState, Platform } from 'react-native';
import { ReducedMotionConfig, ReduceMotion } from 'react-native-reanimated';

import { BloomToast } from '@/components/garden';
import { OpenOnCharge } from '@/components/desk/open-on-charge';
import { ErrorScreen } from '@/components/error-screen';
import { LockGate } from '@/components/lock-screen';
import { RecoveryNotice } from '@/components/recovery-notice';
import { UndoBar } from '@/components/undo-bar';
import { SaveFailedBanner } from '@/components/save-failed-banner';
import { usePhonePortrait } from '@/hooks/use-phone-portrait';
import { useIsDark, useTheme } from '@/hooks/use-theme';
import * as Notifications from 'expo-notifications';

import { startLockWatch } from '@/lib/app-lock';
import { handleNotificationAction } from '@/lib/notification-checkin';
import { startRoutineSync } from '@/lib/routine-sync';
import { prepareNotifications } from '@/lib/reminders';
import { weeklyBackupIfDue } from '@/lib/backup';
import { startFocusDndSync } from '@/lib/focus-dnd';
import { startDeviceSync } from '@/lib/device-sync';
import { startFocusSoundSync } from '@/lib/focus-sound';
import { refreshWeather } from '@/lib/weather';
import { getState, subscribe, useAppState } from '@/lib/store';
import { startWidgetSync } from '@/widgets/sync';

SplashScreen.preventAutoHideAsync();

// A screen that fails to draw shows this in its own place; the rest of the app carries on.
export const unstable_settings = { screenErrorBoundary: ErrorScreen };
export { ErrorScreen as ErrorBoundary };

export default function RootLayout() {
  const t = useTheme();
  const dark = useIsDark();
  const [loaded, error] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_400Regular_Italic,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_700Bold,
  });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  // Each time the app comes to the foreground: make the weekly backup if it is due.
  useEffect(() => {
    const sync = () => {
      weeklyBackupIfDue();
      // Live weather for the garden, if switched on (cached for 30 minutes).
      if (getState().settings.liveWeather) void refreshWeather(false);
    };
    sync();
    const sub = RNAppState.addEventListener('change', (s) => s === 'active' && sync());
    return () => sub.remove();
  }, []);

  // Light / dark from Settings also applies to system parts (keyboard, dialogs, pickers).
  const appearance = useAppState((s) => s.settings.appearance);
  const reduceMotion = useAppState((s) => s.settings.reduceMotion);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    Appearance.setColorScheme(appearance === 'system' ? 'unspecified' : appearance);
  }, [appearance]);

  // Home-screen widgets redraw whenever something changes in the app (Android).
  useEffect(() => startWidgetSync(), []);

  // Upright on phones; free to turn on tablets and foldables.
  usePhonePortrait();

  // Focus sounds follow the focus timer; the app lock watches for returns from the background.
  useEffect(() => startFocusSoundSync(getState, subscribe), []);
  // Do Not Disturb follows the focus timer when the user asked for it (Android).
  useEffect(() => startFocusDndSync(getState, subscribe), []);
  useEffect(() => startLockWatch(), []);

  // Routine tasks for today, and their quiet reminders.
  useEffect(() => startRoutineSync(), []);

  // Sync between phones through the user's own Google Drive (GitHub build only).
  useEffect(() => startDeviceSync(), []);

  // A button on a reminder pressed while the app is open (a press already handled by the
  // background task is skipped inside handleNotificationAction).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    // Channels and the reminder's buttons, once, so a focus alarm is scheduled without delay.
    void prepareNotifications();
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      void handleNotificationAction(r.actionIdentifier, r.notification.request.identifier, r.notification.date);
    });
    return () => sub.remove();
  }, []);

  if (!loaded && !error) return null;

  return (
    <>
      <ReducedMotionConfig mode={reduceMotion ? ReduceMotion.Always : ReduceMotion.System} />
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.background }, animation: 'fade' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="quadrant/[q]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="badges" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="widgets" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="calendar" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="search" options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="places" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="routines" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="routine/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="thottam" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="desk-clock" options={{ statusBarHidden: true, navigationBarHidden: true, contentStyle: { backgroundColor: '#000000' } }} />
        <Stack.Screen name="desk-setup" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="send-flower" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="breathe" options={{ animation: 'fade_from_bottom', gestureEnabled: false }} />
      </Stack>
      <OpenOnCharge />
      <BloomToast />
      <UndoBar />
      <SaveFailedBanner />
      <RecoveryNotice />
      <LockGate />
    </>
  );
}
