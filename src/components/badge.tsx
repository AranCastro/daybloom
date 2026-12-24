/** Badge medal and the celebration shown when a badge is earned. */
import { router } from 'expo-router';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { Confetti } from '@/components/games/fx';
import { Icon } from '@/components/icons';
import { Text } from '@/components/text';
import { Tilt } from '@/components/tilt';
import { Button } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MEDAL_ART } from '@/lib/art';
import { Badge, BadgeTier } from '@/lib/badges';

const TIERS: Record<BadgeTier, { ink: string; label: string }> = {
  bronze: { ink: '#7A431B', label: 'Bronze' },
  silver: { ink: '#4E5B68', label: 'Silver' },
  gold: { ink: '#7E5200', label: 'Gold' },
};

/** The medal picture is a little taller than wide (its ribbon); the coin's centre sits above the middle. */
const TALL = 340 / 300;
const COIN_Y = 0.37;

/** A struck 3D medal with the badge's own symbol on its face; an empty place while it is not earned. */
export function Medal({ badge, size = 64, locked = false }: { badge: Badge; size?: number; locked?: boolean }) {
  const t = useTheme();
  const tier = TIERS[badge.tier];
  const height = size * TALL;
  if (locked) {
    const d = size * 0.9;
    return (
      <View style={[styles.center, { width: size, height }]}>
        <View style={[styles.center, { width: d, height: d, borderRadius: d / 2, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.line, backgroundColor: t.surfaceAlt }]}>
          <Icon name={badge.icon} color={t.textMuted} size={size * 0.36} />
        </View>
      </View>
    );
  }
  const mark = size * 0.32;
  return (
    <View style={{ width: size, height }}>
      <Image source={MEDAL_ART[badge.tier]} style={{ width: size, height }} resizeMode="contain" fadeDuration={0} accessible={false} />
      <View style={{ position: 'absolute', left: (size - mark) / 2, top: height * COIN_Y - mark / 2 }}>
        <Icon name={badge.icon} color={tier.ink} size={mark} strokeWidth={2.1} />
      </View>
    </View>
  );
}

export function tierLabel(tier: BadgeTier) {
  return TIERS[tier].label;
}

/** Full-screen celebration for newly earned badges (shows the first; mentions the rest). */
export function BadgeCelebration({ badges, onClose }: { badges: Badge[]; onClose: () => void }) {
  const t = useTheme();
  const first = badges[0];
  return (
    <Modal visible={!!first} transparent animationType="fade" onRequestClose={onClose}>
      {first && (
        <View style={styles.scrim}>
          <Confetti count={50} />
          <Animated.View entering={ZoomIn.springify().damping(12)} style={[styles.card, { backgroundColor: t.surface }]}>
            <Text variant="label" center>
              New badge · {tierLabel(first.tier)}
            </Text>
            <Animated.View entering={ZoomIn.delay(200).springify().damping(8)}>
              <Tilt width={132} height={132 * TALL}>
                <Medal badge={first} size={132} />
              </Tilt>
            </Animated.View>
            <Text variant="title" center>
              {first.title}
            </Text>
            <Text variant="quoteSm" color="textSecondary" center>
              {first.cheer}
            </Text>
            {badges.length > 1 && (
              <Animated.View entering={FadeIn.delay(400)} style={styles.more}>
                {badges.slice(1, 4).map((b) => (
                  <Medal key={b.id} badge={b} size={34} />
                ))}
                <Text variant="small">
                  +{badges.length - 1} more {badges.length - 1 === 1 ? 'badge' : 'badges'}
                </Text>
              </Animated.View>
            )}
            <Button title="Lovely" onPress={onClose} style={{ alignSelf: 'stretch' }} />
            <Pressable
              onPress={() => {
                onClose();
                router.push('/badges');
              }}
              style={{ padding: 6 }}>
              <Text variant="bodyStrong" color="accent">
                See all badges
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  scrim: { flex: 1, backgroundColor: 'rgba(10,8,6,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 380, borderRadius: Radius.xl, padding: 24, gap: 12, alignItems: 'center' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
