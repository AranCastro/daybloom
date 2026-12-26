/** What every desk clock face is given, and the plain text they share. */
import { StyleSheet, Text as RNText, TextProps } from 'react-native';

import { Fonts } from '@/constants/theme';
import type { Finish } from '@/lib/art';
import type { DeskFinish } from '@/lib/desk-faces';

export type Ink = { text: string; soft: string; line: string; panel: string; fill: string; onFill: string };
export const INK: Ink = { text: '#F8F1E3', soft: '#B9AE9B', line: '#37312A', panel: '#171512', fill: '#F8F1E3', onFill: '#16130F' };
/** Red light at night disturbs sleep the least and keeps the room dark. */
export const NIGHT_INK: Ink = { text: '#D9604A', soft: '#A8483A', line: '#3A1610', panel: '#160806', fill: '#7C2418', onFill: '#FFD9CF' };

export const FINISH: Record<DeskFinish, { name: string; color: string }> = {
  marigold: { name: 'Marigold orange', color: '#F79433' },
  jasmine: { name: 'Jasmine white', color: '#F6E9CC' },
  kurinji: { name: 'Kurinji violet', color: '#8B78E6' },
  leaf: { name: 'Leaf green', color: '#6CC592' },
};

export type FaceProps = {
  w: number;
  h: number;
  now: Date;
  night: boolean;
  finish: Finish;
  h24: boolean;
  ink: Ink;
  /** The running timer or the next task, when there is one. */
  line: string | null;
};

/** Text sized to the face rather than to the type scale, as it is read from across a room. */
export function Line({ size, display, strong, style, ...rest }: TextProps & { size: number; display?: boolean; strong?: boolean }) {
  return (
    <RNText
      maxFontSizeMultiplier={1.2}
      numberOfLines={1}
      style={[styles.line, { fontSize: size, lineHeight: size * 1.35, fontFamily: display ? Fonts.display : strong ? Fonts.bodyStrong : Fonts.body }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({ line: { includeFontPadding: false } });
