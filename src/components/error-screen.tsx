/**
 * Shown in place of a screen that failed to draw, so one fault never closes the whole app.
 * What was typed or ticked is written to the phone first.
 */
import { router, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { flushState } from '@/lib/store';

export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    flushState();
    // A fault at start-up would otherwise leave the splash screen up for good.
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.background }}
      contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <Text variant="title" center>
        This screen could not open
      </Text>
      <Text variant="body" color="textSecondary" center>
        Your tasks, moods and garden are saved on your phone. Try again, or go back to Today.
      </Text>
      <View style={styles.buttons}>
        <Button title="Try again" icon="refresh" onPress={() => void retry()} />
        <Button
          title="Go to Today"
          kind="secondary"
          onPress={() => {
            router.replace('/today');
            void retry();
          }}
        />
      </View>
      <Text variant="caption" center selectable>
        {`For support: ${error.message.slice(0, 200)}`}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', alignSelf: 'center', width: '100%', maxWidth: 440, paddingHorizontal: 24, gap: 14 },
  buttons: { gap: 10, marginVertical: 8 },
});
