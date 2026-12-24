import { Pressable, StyleSheet } from 'react-native';

import { Ink, Line } from '@/components/desk/face';
import { Icon, IconName } from '@/components/icons';
import { tap } from '@/components/ui';

export function DeskButton({ title, icon, ink, main, selected, quiet, onPress }: { title: string; icon?: IconName; ink: Ink; main?: boolean; selected?: boolean; /** Marks the choice with a ring, leaving the filled look to the main button beside it. */ quiet?: boolean; onPress: () => void }) {
  const filled = main || (selected && !quiet);
  const color = filled ? ink.onFill : ink.text;
  return (
    <Pressable
      onPress={() => (tap(), onPress())}
      hitSlop={{ top: 8, bottom: 8 }}
      accessibilityRole="button"
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={({ pressed }) => [styles.button, { backgroundColor: filled ? ink.fill : ink.panel, borderColor: filled || selected ? ink.fill : ink.line, opacity: pressed ? 0.75 : 1 }]}>
      {icon && <Icon name={icon} color={color} size={18} />}
      <Line size={16} strong style={{ color }}>
        {title}
      </Line>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, minWidth: 64, paddingHorizontal: 20, borderRadius: 24, borderWidth: 1 },
});
