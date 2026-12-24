/**
 * Shown once if the saved data was damaged and could not be read: offers the newest weekly backup
 * kept on this phone, rather than quietly starting with an empty garden. Mount once at the root.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { newestWeekly } from '@/lib/backup';
import { prettyDate } from '@/lib/dates';
import { needsRecovery, recoveryAnswered, replaceState } from '@/lib/store';

export function RecoveryNotice() {
  const t = useTheme();
  const [open, setOpen] = useState(needsRecovery);
  const [copy] = useState(() => (open ? newestWeekly() : null));
  if (!open) return null;
  const close = () => {
    recoveryAnswered();
    setOpen(false);
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={styles.scrim}>
        <View style={[styles.card, { backgroundColor: t.surface }]}>
          <Text variant="heading">Your saved data could not be read</Text>
          <Text variant="body" color="textSecondary">
            {copy
              ? `The file on this phone was damaged. Daybloom kept a weekly copy from ${prettyDate(new Date(copy.savedAt))}. Bring it back?`
              : 'The file on this phone was damaged, and there is no weekly copy here. If you saved a backup to Drive, restore it in Settings, under Backup.'}
          </Text>
          {copy && (
            <Button
              title="Bring it back"
              icon="refresh"
              onPress={() => {
                replaceState(copy.data);
                close();
                router.replace('/today');
              }}
            />
          )}
          <Button title={copy ? 'Start afresh' : 'Continue'} kind={copy ? 'secondary' : 'primary'} onPress={close} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(10,8,6,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 400, borderRadius: Radius.xl, padding: 22, gap: 14 },
});
