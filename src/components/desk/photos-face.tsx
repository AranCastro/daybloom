/** Your own pictures, edge to edge, with the time over them. */
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DeskButton } from '@/components/desk/desk-button';
import { Digits, digitsAspect } from '@/components/desk/digits';
import { FaceProps, Line } from '@/components/desk/face';
import { SKY_ART } from '@/lib/art';
import { clockDigits, longDate, spokenTime } from '@/lib/desk-clock';
import { addPhotos, photoAt, useDeskPhotos } from '@/lib/desk-photos';

type Props = FaceProps & { drift: { x: number; y: number }; /** Kept clear for the controls and the camera. */ inset: { left: number; bottom: number } };

export function PhotosFace({ w, h, now, night, h24, ink, line, drift, inset }: Props) {
  const photos = useDeskPhotos();
  const [failed, setFailed] = useState(false);
  const uri = photoAt(photos, now.getTime());
  const wide = w > h;
  const u = Math.min(w, h);
  if (!uri) {
    return (
      <View style={[styles.empty, { paddingBottom: inset.bottom * 0.8, paddingTop: inset.bottom * 0.6 }]} pointerEvents="box-none">
        <View pointerEvents="none" style={styles.words}>
          <Image source={SKY_ART.sun} style={{ width: u * 0.2, height: u * 0.2 }} accessible={false} />
          <Line size={Math.max(20, u * 0.07)} display style={{ color: ink.text }}>
            Your pictures, with the time
          </Line>
          <Line size={15} numberOfLines={2} style={{ color: ink.soft, textAlign: 'center' }}>
            {failed ? 'The pictures could not be copied. Is the phone full?' : 'Family, field trips, maps. They stay on this phone.'}
          </Line>
        </View>
        <DeskButton ink={ink} main icon="image" title="Choose photos" onPress={() => void addPhotos().catch(() => setFailed(true))} />
      </View>
    );
  }
  const text = clockDigits(now, h24);
  const height = Math.min(h * (wide ? 0.32 : 0.15), (w * 0.7) / digitsAspect(text));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={{ uri }} style={[StyleSheet.absoluteFill, { opacity: night ? 0.22 : 1 }]} contentFit="cover" transition={night ? 0 : 1200} accessible={false} />
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.72)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
      <View style={{ position: 'absolute', left: inset.left + 8 + drift.x, right: inset.left + 8, bottom: inset.bottom + 10 - drift.y }}>
        <Digits text={text} height={height} finish={night ? 'ember' : 'jasmine'} label={spokenTime(now, h24)} flip />
        <Line size={Math.max(17, height * 0.2)} display style={[styles.over, night && { color: ink.text }]}>
          {longDate(now)}
        </Line>
        {!!line && (
          <Line size={Math.max(14, height * 0.14)} style={[styles.over, night && { color: ink.text }]}>
            {line}
          </Line>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  words: { alignItems: 'center', gap: 4 },
  over: { color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
});
