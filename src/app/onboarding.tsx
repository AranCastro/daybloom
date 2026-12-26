/**
 * First-run flow: welcome → how it works → your name → your buddy (optional) → reminder.
 * Each step is a full screen with a single decision.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeOut } from 'react-native-reanimated';

import { Icon, IconName } from '@/components/icons';
import { MoodOrb } from '@/components/mood-orb';
import { restoreFromFile } from '@/components/backup';
import { Text } from '@/components/text';
import { Button, Choice, Input, Screen, tap } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { prettyTime } from '@/lib/dates';
import { MOODS } from '@/lib/moods';
import { scheduleDailyReminder } from '@/lib/reminders';
import { addPerson, editPerson, getState, setBuddy, update } from '@/lib/store';
import { canPickContacts, pickContact } from '@/lib/pick-contact';

const STEPS = 5;

export default function Onboarding() {
  const t = useTheme();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(getState().name);
  const [buddyName, setBuddyName] = useState('');
  const [buddyPhone, setBuddyPhone] = useState('');
  /** The person already added, after going back a step. */
  const [buddyId, setBuddyId] = useState<string | null>(null);
  const [hour, setHour] = useState(21);

  const next = () => setStep((s) => Math.min(s + 1, STEPS - 1));
  const back = () => (tap(), setStep((s) => Math.max(s - 1, 0)));

  /** The buddy joins the circle's first section (Call anytime) and becomes the buddy. */
  function saveBuddy(nameIn: string, phone?: string) {
    const n = nameIn.trim();
    if (!n) return;
    if (buddyId) editPerson(buddyId, { name: n, phone });
    else {
      const p = addPerson(n, 1, phone);
      setBuddyId(p.id);
      setBuddy(p.id);
    }
    next();
  }

  async function fromContacts() {
    const c = await pickContact();
    if (c?.name) saveBuddy(c.name, c.phone);
  }

  async function finish(remind = true) {
    // The reminder only counts as on if notifications were actually allowed.
    const ok = remind && Platform.OS !== 'web' && (await scheduleDailyReminder(hour, 0));
    update({ onboarded: true, reminder: { enabled: ok, hour, minute: 0 } });
    router.replace('/today');
  }

  /** A new phone: the backup file brings everything back, so there is nothing to set up. */
  async function fromBackup() {
    tap();
    if ((await restoreFromFile(false)) && getState().onboarded) router.replace('/today');
  }

  return (
    // Screen keeps the fields above the keyboard (components/ui).
    <Screen contentStyle={{ paddingBottom: 12 }}>
        <View style={styles.topRow}>
          {step > 0 ? (
            <Pressable hitSlop={12} onPress={back} accessibilityRole="button" accessibilityLabel="Back">
              <Icon name="back" color={t.textSecondary} />
            </Pressable>
          ) : (
            <View style={{ width: 22 }} />
          )}
          <View style={styles.dots}>
            {Array.from({ length: STEPS }, (_, i) => (
              <View
                key={i}
                style={[styles.dot, { backgroundColor: i <= step ? t.brand : t.textMuted, opacity: i <= step ? 1 : 0.4, width: i === step ? 22 : 7 }]}
              />
            ))}
          </View>
          <View style={{ width: 22 }} />
        </View>

        <Animated.View key={step} entering={FadeIn.duration(380)} exiting={FadeOut.duration(150)} style={styles.body}>
          {step === 0 && <Welcome onNext={next} onRestore={() => void fromBackup()} />}

          {step === 1 && (
            <>
              <View style={{ gap: 10 }}>
                <Text variant="label">How it works</Text>
                <Text variant="title">One calm app.{'\n'}One growing garden.</Text>
              </View>
              <View style={{ gap: 18, marginTop: 8 }}>
                <HowRow n="1" icon="sun" title="Tap once a day" text="Choose how today feels. No writing, no journaling." />
                <HowRow n="2" icon="leaf" title="Everything grows your garden" text="Check-ins, tasks, focus sessions, small breaks and reaching out each grow a flower." />
                <HowRow n="3" icon="people" title="One buddy for hard days" text="After a few low days in a row, one tap asks them to call you. No app or setup for them." />
                <HowRow n="4" icon="lock" title="Nothing is sent without you" text="You press Send, and the message never mentions your mood. Your answers stay on this phone." />
              </View>
              <View style={{ flex: 1 }} />
              <Button title="Sounds good" onPress={next} />
            </>
          )}

          {step === 2 && (
            <>
              <View style={{ gap: 10 }}>
                <Text variant="label">About you</Text>
                <Text variant="title">What should your buddy call you?</Text>
                <Text variant="body" color="textSecondary">
                  This is the only word about you they will ever see.
                </Text>
              </View>
              <Input value={name} onChangeText={setName} placeholder="Your first name" autoCapitalize="words" autoFocus />
              <View style={{ flex: 1 }} />
              <Button
                title="Continue"
                disabled={!name.trim()}
                onPress={() => {
                  update({ name: name.trim() });
                  next();
                }}
              />
            </>
          )}

          {step === 3 && (
            <>
              <View style={{ gap: 10 }}>
                <Text variant="label">Your buddy</Text>
                <Text variant="title">Who would pick up the phone for you?</Text>
                <Text variant="body" color="textSecondary">
                  A sibling, a close friend, a parent. They need no app and no invite: on hard days, one tap lets you
                  message them.
                </Text>
              </View>
              {canPickContacts && <Button title="Choose from contacts" icon="people" onPress={fromContacts} />}
              <Input value={buddyName} onChangeText={setBuddyName} placeholder="Or type their first name" autoCapitalize="words" />
              <Input value={buddyPhone} onChangeText={setBuddyPhone} placeholder="Their phone number" keyboardType="phone-pad" />
              <View style={{ flex: 1 }} />
              <Button title="Continue" disabled={!buddyName.trim()} onPress={() => saveBuddy(buddyName, buddyPhone)} />
              <Pressable onPress={next} accessibilityRole="button" style={styles.skip}>
                <Text variant="small" color="textMuted">
                  I will choose later
                </Text>
              </Pressable>
            </>
          )}

          {step === 4 && (
            <>
              <View style={{ gap: 10 }}>
                <Text variant="label">A gentle reminder</Text>
                <Text variant="title">When should we ask how your day was?</Text>
                <Text variant="body" color="textSecondary">
                  Once a day, at the time you choose. You can change it any time.
                </Text>
              </View>
              <Choice
                options={[
                  { label: '8 AM', value: 8 },
                  { label: '1 PM', value: 13 },
                  { label: '7 PM', value: 19 },
                  { label: '9 PM', value: 21 },
                ]}
                value={hour}
                onChange={setHour}
              />
              <Text variant="small" center>
                Every day at {prettyTime(hour, 0)}
              </Text>
              <View style={{ flex: 1 }} />
              <Button title="Start" onPress={() => finish()} />
              <Pressable onPress={() => finish(false)} accessibilityRole="button" style={styles.skip}>
                <Text variant="small" color="textMuted">
                  No reminder, thanks
                </Text>
              </Pressable>
            </>
          )}
        </Animated.View>
    </Screen>
  );
}

/** What the app does, in three lines, before the first question. */
const WELCOME: { icon: IconName; title: string; text: string }[] = [
  { icon: 'sun', title: 'Note the day', text: 'One tap for how it feels' },
  { icon: 'grid', title: 'Sort what matters', text: 'Tasks and routines in four boxes' },
  { icon: 'leaf', title: 'Grow a garden', text: 'Every small step plants a flower' },
];

function Welcome({ onNext, onRestore }: { onNext: () => void; onRestore: () => void }) {
  const t = useTheme();
  return (
    <>
      <View style={styles.orbs}>
        {MOODS.map((m, i) => (
          <Animated.View
            key={m.value}
            entering={FadeInUp.delay(120 * i).springify().damping(13)}
            style={{ marginTop: [30, 0, 40, 8, 26][i] }}>
            <MoodOrb mood={m} size={[58, 72, 64, 52, 46][i]} breathe={i === 1} />
          </Animated.View>
        ))}
      </View>
      <Animated.View entering={FadeInDown.delay(500).duration(600)} style={{ gap: 14 }}>
        <Text variant="hero">Daybloom</Text>
        <Text variant="quote" color="textSecondary">
          Grow a little every day. And on the heavy days, let help find you.
        </Text>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(650).duration(600)} style={{ gap: 16 }}>
        {WELCOME.map((w) => (
          <View key={w.title} style={styles.how}>
            <View style={[styles.howIcon, { backgroundColor: t.surface, borderColor: t.line }]}>
              <Icon name={w.icon} color={t.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{w.title}</Text>
              <Text variant="small">{w.text}</Text>
            </View>
          </View>
        ))}
      </Animated.View>
      <View style={{ flex: 1 }} />
      <Animated.View entering={FadeInDown.delay(800)}>
        <Button title="Begin" icon="arrow" onPress={onNext} />
        <Pressable onPress={onRestore} accessibilityRole="button" style={styles.skip}>
          <Text variant="small" color="textMuted">
            I have a backup
          </Text>
        </Pressable>
      </Animated.View>
    </>
  );
}

function HowRow({ n, icon, title, text }: { n: string; icon: IconName; title: string; text: string }) {
  const t = useTheme();
  return (
    <View style={styles.how}>
      <View style={[styles.howIcon, { backgroundColor: t.surface, borderColor: t.line }]}>
        <Icon name={icon} color={t.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">
          {n}. {title}
        </Text>
        <Text variant="small">{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 32 },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { height: 7, borderRadius: 4 },
  body: { flex: 1, gap: 22, paddingTop: 20, paddingBottom: 12, minHeight: 560 },
  orbs: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 24, marginBottom: 36 },
  how: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  howIcon: { width: 48, height: 48, borderRadius: Radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  skip: { alignSelf: 'center', padding: 12 },
});
