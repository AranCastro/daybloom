/** Your card on the desk: name, work and a QR code for visitors, students and workshop rooms. */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { DeskButton } from '@/components/desk/desk-button';
import { FaceProps, Line } from '@/components/desk/face';
import { cardCodes, EXAMPLE_CARD, hasCard, qrPath } from '@/lib/desk-card';
import { useAppState } from '@/lib/store';

/** Clear squares round the code; scanners need four. */
const QUIET = 4;

/** Always dark on light: many cameras cannot read a code the other way round. */
export function CodeCard({ data, size, caption, night }: { data: string; size: number; caption: string; night: boolean }) {
  const qr = qrPath(data);
  if (!qr) return null;
  const n = qr.size + QUIET * 2;
  return (
    <View style={[styles.code, { backgroundColor: night ? '#C9A79B' : '#FFFDF8', borderRadius: size * 0.09 }]}>
      <Svg width={size} height={size} viewBox={`${-QUIET} ${-QUIET} ${n} ${n}`} accessibilityLabel={`QR code: ${caption}`}>
        <Path d={qr.d} fill="#16130F" />
      </Svg>
      <Line size={Math.max(12, size * 0.066)} strong style={{ color: '#3B352C', maxWidth: size, marginTop: -size * 0.05, marginBottom: size * 0.035 }}>
        {caption}
      </Line>
    </View>
  );
}

export function CardFace({ w, h, night, ink }: Pick<FaceProps, 'w' | 'h' | 'night' | 'ink'>) {
  const mine = useAppState((s) => s.settings.deskCard);
  const avatar = useAppState((s) => s.avatar);
  const [at, setAt] = useState(0);
  const own = hasCard(mine);
  const card = own ? mine : EXAMPLE_CARD;
  const codes = cardCodes(card);
  const code = codes[Math.min(at, codes.length - 1)];
  const wide = w > h;
  const size = wide ? Math.min(h * 0.8, w * 0.4) : Math.min(w * 0.72, h * 0.4);
  const room = wide ? w - size - w * 0.09 : w * 0.92;
  const u = Math.min(wide ? h : h * 0.5, room);
  const photo = !own ? require('../../../assets/images/creator.jpg') : avatar?.kind === 'photo' ? { uri: avatar.uri } : null;
  const face = u * 0.24;
  const names = photo && wide ? room - face - u * 0.04 : room;
  const align = wide ? 'flex-start' : 'center';
  return (
    <View style={[styles.face, { flexDirection: wide ? 'row' : 'column', gap: wide ? w * 0.05 : 18 }]} pointerEvents="box-none">
      <View style={{ width: room, alignItems: align }} pointerEvents="box-none">
        <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'center', gap: u * 0.04 }} pointerEvents="none">
          {photo && <Image source={photo} style={{ width: face, height: face, borderRadius: face / 2, opacity: night ? 0.45 : 1 }} contentFit="cover" accessible={false} />}
          <View style={{ alignItems: align, maxWidth: names }}>
            <Line size={Math.min(u * 0.135, (names / Math.max(10, card.name.length)) * 1.75)} display style={{ color: ink.text }}>
              {card.name}
            </Line>
            {!!card.role && (
              <Line size={Math.max(15, u * 0.055)} numberOfLines={2} style={{ color: ink.text, textAlign: wide ? 'left' : 'center' }}>
                {card.role}
              </Line>
            )}
            {!!card.place && (
              <Line size={Math.max(14, u * 0.05)} style={{ color: ink.soft }}>
                {card.place}
              </Line>
            )}
          </View>
        </View>
        {codes.length > 1 && (
          <View style={[styles.links, { justifyContent: align }]} pointerEvents="box-none">
            {codes.map((x, i) => (
              <DeskButton key={`${i}${x.label}`} ink={ink} title={x.label} selected={x === code} onPress={() => setAt(i)} />
            ))}
          </View>
        )}
        {!own && (
          <View style={[styles.links, { justifyContent: align, alignItems: 'center' }]} pointerEvents="box-none">
            <DeskButton ink={ink} main title="Make your own card" onPress={() => router.push('/desk-setup')} />
            <Line size={14} style={{ color: ink.soft }}>
              This one is an example
            </Line>
          </View>
        )}
      </View>
      {code && (
        <View pointerEvents="none">
          <CodeCard data={code.data} size={size} caption={code.hint} night={night} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  code: { alignItems: 'center', overflow: 'hidden' },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
});
