/** The Earth by day and by night, 20 degrees apart (assets/globe, made by scripts/3d/globe.py from NASA's Blue Marble and Black Marble). */
import type { ImageSourcePropType } from 'react-native';

/** The globe's radius as a share of half the picture; the rest is its glow. */
export const GLOBE_RADIUS = 0.94;

/** By central longitude in degrees east. */
export const GLOBE_DAY: Record<number, ImageSourcePropType> = {
  0: require('../../assets/globe/globe-day-0.webp'),
  20: require('../../assets/globe/globe-day-20.webp'),
  40: require('../../assets/globe/globe-day-40.webp'),
  60: require('../../assets/globe/globe-day-60.webp'),
  80: require('../../assets/globe/globe-day-80.webp'),
  100: require('../../assets/globe/globe-day-100.webp'),
  120: require('../../assets/globe/globe-day-120.webp'),
  140: require('../../assets/globe/globe-day-140.webp'),
  160: require('../../assets/globe/globe-day-160.webp'),
  180: require('../../assets/globe/globe-day-180.webp'),
  200: require('../../assets/globe/globe-day-200.webp'),
  220: require('../../assets/globe/globe-day-220.webp'),
  240: require('../../assets/globe/globe-day-240.webp'),
  260: require('../../assets/globe/globe-day-260.webp'),
  280: require('../../assets/globe/globe-day-280.webp'),
  300: require('../../assets/globe/globe-day-300.webp'),
  320: require('../../assets/globe/globe-day-320.webp'),
  340: require('../../assets/globe/globe-day-340.webp'),
};

/** By central longitude in degrees east. */
export const GLOBE_NIGHT: Record<number, ImageSourcePropType> = {
  0: require('../../assets/globe/globe-night-0.webp'),
  20: require('../../assets/globe/globe-night-20.webp'),
  40: require('../../assets/globe/globe-night-40.webp'),
  60: require('../../assets/globe/globe-night-60.webp'),
  80: require('../../assets/globe/globe-night-80.webp'),
  100: require('../../assets/globe/globe-night-100.webp'),
  120: require('../../assets/globe/globe-night-120.webp'),
  140: require('../../assets/globe/globe-night-140.webp'),
  160: require('../../assets/globe/globe-night-160.webp'),
  180: require('../../assets/globe/globe-night-180.webp'),
  200: require('../../assets/globe/globe-night-200.webp'),
  220: require('../../assets/globe/globe-night-220.webp'),
  240: require('../../assets/globe/globe-night-240.webp'),
  260: require('../../assets/globe/globe-night-260.webp'),
  280: require('../../assets/globe/globe-night-280.webp'),
  300: require('../../assets/globe/globe-night-300.webp'),
  320: require('../../assets/globe/globe-night-320.webp'),
  340: require('../../assets/globe/globe-night-340.webp'),
};
