import { Alert, Platform } from 'react-native';

/** Asks before a running focus session is thrown away. */
export function confirmStop(onYes: () => void) {
  const title = 'Stop this session?';
  const msg = 'The flower will not grow if you stop now.';
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${msg}`)) onYes();
    return;
  }
  Alert.alert(title, msg, [
    { text: 'Keep going', style: 'cancel' },
    { text: 'Stop', style: 'destructive', onPress: onYes },
  ]);
}
