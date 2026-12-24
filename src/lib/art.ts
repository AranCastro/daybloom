/** Written by scripts/3d/pack.py: the 3D renders in assets/3d. Do not edit by hand. */
import type { ImageSourcePropType } from 'react-native';

type Art = Record<string, ImageSourcePropType>;

export const FLOWER_ART: Art = {
  daisy: require('../../assets/3d/flower-daisy.webp'),
  'golden-lotus': require('../../assets/3d/flower-golden-lotus.webp'),
  hibiscus: require('../../assets/3d/flower-hibiscus.webp'),
  jasmine: require('../../assets/3d/flower-jasmine.webp'),
  lotus: require('../../assets/3d/flower-lotus.webp'),
  marigold: require('../../assets/3d/flower-marigold.webp'),
  neelakurinji: require('../../assets/3d/flower-neelakurinji.webp'),
  orchid: require('../../assets/3d/flower-orchid.webp'),
  parijat: require('../../assets/3d/flower-parijat.webp'),
  periwinkle: require('../../assets/3d/flower-periwinkle.webp'),
  sunflower: require('../../assets/3d/flower-sunflower.webp'),
  tulip: require('../../assets/3d/flower-tulip.webp'),
};

export const STEM_ART: Art = {
  daisy: require('../../assets/3d/stem-daisy.webp'),
  'golden-lotus': require('../../assets/3d/stem-golden-lotus.webp'),
  hibiscus: require('../../assets/3d/stem-hibiscus.webp'),
  jasmine: require('../../assets/3d/stem-jasmine.webp'),
  lotus: require('../../assets/3d/stem-lotus.webp'),
  marigold: require('../../assets/3d/stem-marigold.webp'),
  neelakurinji: require('../../assets/3d/stem-neelakurinji.webp'),
  orchid: require('../../assets/3d/stem-orchid.webp'),
  parijat: require('../../assets/3d/stem-parijat.webp'),
  periwinkle: require('../../assets/3d/stem-periwinkle.webp'),
  sunflower: require('../../assets/3d/stem-sunflower.webp'),
  tulip: require('../../assets/3d/stem-tulip.webp'),
};

export const MOOD_ART: Art = {
  1: require('../../assets/3d/mood-1.webp'),
  '1-plain': require('../../assets/3d/mood-1-plain.webp'),
  2: require('../../assets/3d/mood-2.webp'),
  '2-plain': require('../../assets/3d/mood-2-plain.webp'),
  3: require('../../assets/3d/mood-3.webp'),
  '3-plain': require('../../assets/3d/mood-3-plain.webp'),
  4: require('../../assets/3d/mood-4.webp'),
  '4-plain': require('../../assets/3d/mood-4-plain.webp'),
  5: require('../../assets/3d/mood-5.webp'),
  '5-plain': require('../../assets/3d/mood-5-plain.webp'),
};

export const HOUR_ART: Art = {
  1: require('../../assets/3d/hour-1.webp'),
  2: require('../../assets/3d/hour-2.webp'),
  3: require('../../assets/3d/hour-3.webp'),
  4: require('../../assets/3d/hour-4.webp'),
  5: require('../../assets/3d/hour-5.webp'),
  6: require('../../assets/3d/hour-6.webp'),
  7: require('../../assets/3d/hour-7.webp'),
  8: require('../../assets/3d/hour-8.webp'),
  9: require('../../assets/3d/hour-9.webp'),
  10: require('../../assets/3d/hour-10.webp'),
  11: require('../../assets/3d/hour-11.webp'),
  12: require('../../assets/3d/hour-12.webp'),
};

export const HOUR_NIGHT_ART: Art = {
  1: require('../../assets/3d/night-1.webp'),
  2: require('../../assets/3d/night-2.webp'),
  3: require('../../assets/3d/night-3.webp'),
  4: require('../../assets/3d/night-4.webp'),
  5: require('../../assets/3d/night-5.webp'),
  6: require('../../assets/3d/night-6.webp'),
  7: require('../../assets/3d/night-7.webp'),
  8: require('../../assets/3d/night-8.webp'),
  9: require('../../assets/3d/night-9.webp'),
  10: require('../../assets/3d/night-10.webp'),
  11: require('../../assets/3d/night-11.webp'),
  12: require('../../assets/3d/night-12.webp'),
};

export const PLANT_ART: Art = {
  0: require('../../assets/3d/plant-0.webp'),
  1: require('../../assets/3d/plant-1.webp'),
  2: require('../../assets/3d/plant-2.webp'),
  3: require('../../assets/3d/plant-3.webp'),
  4: require('../../assets/3d/plant-4.webp'),
  5: require('../../assets/3d/plant-5.webp'),
  6: require('../../assets/3d/plant-6.webp'),
  7: require('../../assets/3d/plant-7.webp'),
  8: require('../../assets/3d/plant-8.webp'),
  9: require('../../assets/3d/plant-9.webp'),
  10: require('../../assets/3d/plant-10.webp'),
  11: require('../../assets/3d/plant-11.webp'),
  12: require('../../assets/3d/plant-12.webp'),
};

export const MEDAL_ART: Art = {
  bronze: require('../../assets/3d/medal-bronze.webp'),
  gold: require('../../assets/3d/medal-gold.webp'),
  silver: require('../../assets/3d/medal-silver.webp'),
};

export const BUBBLE_ART: Art = {
  0: require('../../assets/3d/bubble-0.webp'),
  1: require('../../assets/3d/bubble-1.webp'),
  2: require('../../assets/3d/bubble-2.webp'),
  3: require('../../assets/3d/bubble-3.webp'),
  4: require('../../assets/3d/bubble-4.webp'),
  5: require('../../assets/3d/bubble-5.webp'),
  6: require('../../assets/3d/bubble-6.webp'),
};

export type Finish = 'ember' | 'jasmine' | 'kurinji' | 'leaf' | 'marigold';

export const DIGIT_ART: Record<Finish, Art> = {
  ember: {
    '0': require('../../assets/3d/digit-ember-0.webp'),
    '1': require('../../assets/3d/digit-ember-1.webp'),
    '2': require('../../assets/3d/digit-ember-2.webp'),
    '3': require('../../assets/3d/digit-ember-3.webp'),
    '4': require('../../assets/3d/digit-ember-4.webp'),
    '5': require('../../assets/3d/digit-ember-5.webp'),
    '6': require('../../assets/3d/digit-ember-6.webp'),
    '7': require('../../assets/3d/digit-ember-7.webp'),
    '8': require('../../assets/3d/digit-ember-8.webp'),
    '9': require('../../assets/3d/digit-ember-9.webp'),
    ':': require('../../assets/3d/digit-ember-colon.webp'),
  },
  jasmine: {
    '0': require('../../assets/3d/digit-jasmine-0.webp'),
    '1': require('../../assets/3d/digit-jasmine-1.webp'),
    '2': require('../../assets/3d/digit-jasmine-2.webp'),
    '3': require('../../assets/3d/digit-jasmine-3.webp'),
    '4': require('../../assets/3d/digit-jasmine-4.webp'),
    '5': require('../../assets/3d/digit-jasmine-5.webp'),
    '6': require('../../assets/3d/digit-jasmine-6.webp'),
    '7': require('../../assets/3d/digit-jasmine-7.webp'),
    '8': require('../../assets/3d/digit-jasmine-8.webp'),
    '9': require('../../assets/3d/digit-jasmine-9.webp'),
    ':': require('../../assets/3d/digit-jasmine-colon.webp'),
  },
  kurinji: {
    '0': require('../../assets/3d/digit-kurinji-0.webp'),
    '1': require('../../assets/3d/digit-kurinji-1.webp'),
    '2': require('../../assets/3d/digit-kurinji-2.webp'),
    '3': require('../../assets/3d/digit-kurinji-3.webp'),
    '4': require('../../assets/3d/digit-kurinji-4.webp'),
    '5': require('../../assets/3d/digit-kurinji-5.webp'),
    '6': require('../../assets/3d/digit-kurinji-6.webp'),
    '7': require('../../assets/3d/digit-kurinji-7.webp'),
    '8': require('../../assets/3d/digit-kurinji-8.webp'),
    '9': require('../../assets/3d/digit-kurinji-9.webp'),
    ':': require('../../assets/3d/digit-kurinji-colon.webp'),
  },
  leaf: {
    '0': require('../../assets/3d/digit-leaf-0.webp'),
    '1': require('../../assets/3d/digit-leaf-1.webp'),
    '2': require('../../assets/3d/digit-leaf-2.webp'),
    '3': require('../../assets/3d/digit-leaf-3.webp'),
    '4': require('../../assets/3d/digit-leaf-4.webp'),
    '5': require('../../assets/3d/digit-leaf-5.webp'),
    '6': require('../../assets/3d/digit-leaf-6.webp'),
    '7': require('../../assets/3d/digit-leaf-7.webp'),
    '8': require('../../assets/3d/digit-leaf-8.webp'),
    '9': require('../../assets/3d/digit-leaf-9.webp'),
    ':': require('../../assets/3d/digit-leaf-colon.webp'),
  },
  marigold: {
    '0': require('../../assets/3d/digit-marigold-0.webp'),
    '1': require('../../assets/3d/digit-marigold-1.webp'),
    '2': require('../../assets/3d/digit-marigold-2.webp'),
    '3': require('../../assets/3d/digit-marigold-3.webp'),
    '4': require('../../assets/3d/digit-marigold-4.webp'),
    '5': require('../../assets/3d/digit-marigold-5.webp'),
    '6': require('../../assets/3d/digit-marigold-6.webp'),
    '7': require('../../assets/3d/digit-marigold-7.webp'),
    '8': require('../../assets/3d/digit-marigold-8.webp'),
    '9': require('../../assets/3d/digit-marigold-9.webp'),
    ':': require('../../assets/3d/digit-marigold-colon.webp'),
  },
};

/** Width of each numeral for a height of 1. */
export const DIGIT_ASPECT: Record<string, number> = {'0': 0.767, '1': 0.54, '2': 0.715, '3': 0.66, '4': 0.738, '5': 0.654, '6': 0.712, '7': 0.652, '8': 0.708, '9': 0.712, ':': 0.225};

export const SKY_ART = {
  bee: require('../../assets/3d/bee.webp') as ImageSourcePropType,
  cloud: require('../../assets/3d/cloud.webp') as ImageSourcePropType,
  cloudDark: require('../../assets/3d/cloud-dark.webp') as ImageSourcePropType,
  flame: require('../../assets/3d/flame.webp') as ImageSourcePropType,
  moon: require('../../assets/3d/moon.webp') as ImageSourcePropType,
  sun: require('../../assets/3d/sun.webp') as ImageSourcePropType,
};
