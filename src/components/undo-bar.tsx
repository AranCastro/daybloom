/** "Not done · Undo" at the foot of the screen for a few seconds, then gone. Mount once at the root. */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { Text } from '@/components/text';
import { tap } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';
import { onUndoOffer, UNDO_MS, UndoOffer } from '@/lib/undo';

export function UndoBar() {
  const t = useTheme();
  const bottom = useTabBarInset();
  const [offer, setOffer] = useState<UndoOffer | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const off = onUndoOffer((o) => {
      setOffer(o);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setOffer(null), UNDO_MS);
    });
    return () => {
      off();
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (!offer) return null;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: bottom + 12 }]}>
      <Animated.View entering={FadeInDown.duration(180)} exiting={FadeOutDown.duration(160)} style={[styles.bar, { backgroundColor: t.text }]} accessibilityLiveRegion="polite">
        <Text variant="bodySm" numberOfLines={1} style={{ color: t.background, flexShrink: 1 }}>
          {offer.text}
        </Text>
        <Pressable
          onPress={() => {
            tap();
            offer.undo();
            setOffer(null);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Undo: ${offer.text}`}
          style={styles.undo}>
          <Text variant="bodySm" strong style={{ color: t.background, textDecorationLine: 'underline' }}>
            Undo
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Left of the matrix's add button.
  wrap: { position: 'absolute', left: 16, right: 88, zIndex: 90, alignItems: 'flex-start' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: Radius.pill, paddingLeft: 18, paddingRight: 6, maxWidth: 420 },
  undo: { minHeight: 48, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
});
