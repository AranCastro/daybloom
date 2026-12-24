/**
 * Floating pill tab bar. Every tab shows its name under its icon, so none has to be guessed;
 * the active one gets a filled pill behind the icon. Tabs keep equal widths, so nothing jumps.
 * On iOS 26 and later the bar is Liquid Glass.
 */
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, IconName } from '@/components/icons';
import { Text } from '@/components/text';
import { tap } from '@/components/ui';
import { Radius, Shadow, TabBarHeight, TabBarMinBottom } from '@/constants/theme';
import { usePreloadTabs } from '@/hooks/use-preload-tabs';
import { useIsDark, useTheme } from '@/hooks/use-theme';

const ICONS: Record<string, IconName> = {
  today: 'sun',
  matrix: 'grid',
  focus: 'clock',
  journey: 'leaf',
  circle: 'people',
  play: 'play',
};

const glass = Platform.OS === 'ios' && isLiquidGlassAvailable();

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const t = useTheme();
  const dark = useIsDark();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  usePreloadTabs({ state, navigation });
  const barWidth = Math.min(width - 24, 440);
  // Android elevation draws through a translucent fill, so the bar is opaque there.
  const fill = glass ? 'transparent' : Platform.OS === 'android' ? t.tabBarSolid : t.tabBar;

  const items = state.routes.map((route, index) => {
    const focused = state.index === index;
    const title = descriptors[route.key].options.title ?? route.name;
    return (
        <Pressable
          key={route.key}
          accessibilityRole="tab"
          aria-selected={focused}
          accessibilityLabel={title}
          onPress={() => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              tap();
              navigation.navigate(route.name);
            }
          }}
          style={styles.item}>
          <View style={styles.iconBox}>
            {focused && <Animated.View entering={ZoomIn.duration(180)} style={[styles.pill, { backgroundColor: t.brand }]} />}
            {/* Its own layer: on the web an absolute pill would otherwise paint over the icon. */}
            <View style={styles.icon}>
              <Icon name={ICONS[route.name] ?? 'sun'} color={focused ? t.brandText : t.textSecondary} size={20} />
            </View>
          </View>
          <Text variant="micro" strong numberOfLines={1} maxFontSizeMultiplier={1.15} color={focused ? 'text' : 'textSecondary'}>
            {title}
          </Text>
        </Pressable>
    );
  });

  const barStyle = [styles.bar, { width: barWidth, backgroundColor: fill, borderColor: t.line }, !glass && Shadow.md];
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, TabBarMinBottom) }]}>
      {glass ? (
        <GlassView glassEffectStyle="regular" colorScheme={dark ? 'dark' : 'light'} style={barStyle}>
          {items}
        </GlassView>
      ) : (
        <View style={barStyle}>{items}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    height: TabBarHeight,
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconBox: { width: 46, height: 28, alignItems: 'center', justifyContent: 'center' },
  icon: { zIndex: 1 },
  pill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: Radius.pill },
});
