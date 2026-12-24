/** Garden flowers and the potted plant: 3D renders (assets/3d, made by scripts/3d). */
import { Image } from 'react-native';

import { FLOWER_ART, PLANT_ART, STEM_ART } from '@/lib/art';
import { FlowerKind } from '@/lib/flowers';

/** One flower, as a head on its own or standing on its stem. */
export function Flower({ kind, size = 64, stem = false }: { kind: FlowerKind; size?: number; stem?: boolean }) {
  // React Native's own Image, not expo-image: shared cards are captured as pictures (view-shot).
  return <Image source={(stem ? STEM_ART : FLOWER_ART)[kind.id]} style={{ width: size, height: size }} resizeMode="contain" fadeDuration={0} accessible={false} />;
}

const STAGES = 12;
/** Width of a plant picture for a height of 1. */
export const PLANT_ASPECT = 480 / 680;

/** Which picture shows the plant at `grow` (0 a sprout, 1 a bud about to open). */
export function plantStage(grow: number): number {
  return Math.round(Math.min(1, Math.max(0, grow)) * STAGES);
}

/** The potted plant of a focus session. */
export function Plant({ size = 64, grow = 0 }: { size?: number; grow?: number }) {
  return <Image source={PLANT_ART[plantStage(grow)]} style={{ height: size, width: size * PLANT_ASPECT }} resizeMode="contain" fadeDuration={0} accessible={false} />;
}
