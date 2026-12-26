/** The Earth as it is lit now. The day and night pictures are NASA's; the line between them is worked out each minute. */
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Image as SvgImage, Path } from 'react-native-svg';

import { City, globeView, nightPath, onGlobe } from '@/lib/earth';
import { GLOBE_DAY, GLOBE_NIGHT, GLOBE_RADIUS } from '@/lib/globe-art';

/**
 * Dusk from the sun on the horizon to 14 degrees below it, in steps too fine to see. Each entry is how low the sun
 * is and how much of the night picture to add there, so that the layers together follow a smooth curve.
 */
const DUSK = (() => {
  const steps = 14;
  let before = 0;
  return Array.from({ length: steps }, (_, i) => {
    const x = (i + 1) / steps;
    const total = x * x * (3 - 2 * x);
    const add = (total - before) / (1 - before);
    before = total;
    return [1 - i * (15 / steps), Math.min(1, add)] as const;
  });
})();

type Props = { size: number; t: number; centre: number; home: City | null; cities: City[]; pin: string; dim?: boolean };

export function Globe({ size, t, centre, home, cities, pin, dim }: Props) {
  const view = globeView(centre);
  const c = size / 2;
  const r = c * GLOBE_RADIUS;
  const spot = (x: City) => {
    const p = onGlobe(x, view);
    return p.z > 0.05 ? { x: c + p.x * r, y: c - p.y * r } : null;
  };
  const at = home && spot(home);
  const layers = DUSK.flatMap(([low, share], i) => {
    const d = nightPath(t, view, low, r, c, c);
    return d ? [{ id: `night${i}`, d, share }] : [];
  });
  return (
    <View style={{ width: size, height: size, opacity: dim ? 0.75 : 1 }} accessible accessibilityRole="image" accessibilityLabel={`The Earth now, day and night${home ? `, seen from above ${home.name}` : ''}`}>
      <Image source={GLOBE_DAY[view]} style={{ width: size, height: size }} fadeDuration={0} accessible={false} />
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          {layers.map((x) => (
            <ClipPath key={x.id} id={x.id}>
              <Path d={x.d} />
            </ClipPath>
          ))}
        </Defs>
        {layers.map((x) => (
          <G key={x.id} clipPath={`url(#${x.id})`}>
            <SvgImage href={GLOBE_NIGHT[view]} width={size} height={size} opacity={x.share} preserveAspectRatio="xMidYMid slice" />
          </G>
        ))}
        {cities.map((x) => {
          const p = spot(x);
          return p && <Circle key={x.id} cx={p.x} cy={p.y} r={size * 0.009} fill="#FFFFFF" stroke="#16130F" strokeWidth={1} />;
        })}
        {at && (
          <>
            <Circle cx={at.x} cy={at.y} r={size * 0.034} fill="none" stroke={pin} strokeWidth={size * 0.007} opacity={0.9} />
            <Circle cx={at.x} cy={at.y} r={size * 0.013} fill={pin} stroke="#16130F" strokeWidth={1} />
          </>
        )}
      </Svg>
    </View>
  );
}
