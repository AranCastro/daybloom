/** Sets up the desk clock: its faces, panels, cities, countdown dates, photos, your card and the screen saver. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Switch, View } from 'react-native';

import { MonthCalendar } from '@/components/calendar';
import { CodeCard } from '@/components/desk/card-face';
import { Icon } from '@/components/icons';
import { Text } from '@/components/text';
import { Button, Card, Divider, Input, Row, Screen, Tappable, tap } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { daysBetween, fromKey } from '@/lib/dates';
import { cardCodes, cleanCard, cleanUrl, DeskCard, EXAMPLE_CARD, hasCard, hostOf, MAX_LINKS } from '@/lib/desk-card';
import { longDate } from '@/lib/desk-clock';
import { MAX_DATES } from '@/lib/desk-dates';
import { addPhotos, MAX_PHOTOS, removePhoto, useDeskPhotos } from '@/lib/desk-photos';
import { FACE_INFO, moveFace, orderedFaces } from '@/lib/desk-setup';
import { CITIES, City, cityOf, homeCity, MAX_CITIES } from '@/lib/earth';
import { openScreenSaverSettings, screenSaverSupported } from '@/lib/standby';
import { DESK_PANELS, DeskFace, DeskPanel, newId, setSettings, useAppState } from '@/lib/store';

const PANEL_NAME: Record<DeskPanel, string> = { dial: 'Dial', digits: 'Digits', month: 'Month', sky: 'Sun and moon', weather: 'Weather', next: 'Tasks', streak: 'Streak' };

export default function DeskSetup() {
  const t = useTheme();
  return (
    <Screen>
      <Pressable hitSlop={12} onPress={() => (tap(), router.canGoBack() ? router.back() : router.replace('/settings'))} accessibilityRole="button" accessibilityLabel="Back" style={{ height: 32, justifyContent: 'center' }}>
        <Icon name="back" color={t.textSecondary} />
      </Pressable>
      <Text variant="title">Desk clock</Text>
      <Faces />
      <Panels />
      <Cities />
      <Dates />
      <Photos />
      <MyCard />
      <Saver />
      <Button title="Open the desk clock" icon="stand" onPress={() => router.push('/desk-clock')} />
    </Screen>
  );
}

function Faces() {
  const t = useTheme();
  const order = useAppState((s) => s.settings.deskOrder);
  const hidden = useAppState((s) => s.settings.deskHidden);
  const auto = useAppState((s) => s.settings.deskAuto);
  const list = orderedFaces(order);
  const shown = list.filter((f) => !hidden.includes(f)).length;
  const move = (f: DeskFace, by: 1 | -1) => (tap(), setSettings({ deskOrder: moveFace(order, f, by) }));
  return (
    <Card>
      <Text variant="heading">Faces</Text>
      <Text variant="small">Swipe left and right through the ones that are on, in this order.</Text>
      {list.map((f, i) => {
        const on = !hidden.includes(f);
        const { name, detail } = FACE_INFO[f];
        return (
          <View key={f} style={styles.line}>
            <View style={styles.arrows}>
              <Pressable disabled={i === 0} hitSlop={{ left: 10, right: 6, top: 4 }} onPress={() => move(f, -1)} accessibilityRole="button" accessibilityLabel={`Move ${name} up`} style={[styles.arrow, { opacity: i === 0 ? 0.25 : 1 }]}>
                <Icon name="arrow" color={t.textSecondary} size={18} />
              </Pressable>
              <Pressable disabled={i === list.length - 1} hitSlop={{ left: 10, right: 6, bottom: 4 }} onPress={() => move(f, 1)} accessibilityRole="button" accessibilityLabel={`Move ${name} down`} style={[styles.arrow, { transform: [{ rotate: '90deg' }], opacity: i === list.length - 1 ? 0.25 : 1 }]}>
                <Icon name="arrow" color={t.textSecondary} size={18} />
              </Pressable>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" color={on ? 'text' : 'textMuted'}>
                {name}
              </Text>
              <Text variant="small">{detail}</Text>
            </View>
            {/* The last face cannot be switched off. */}
            <Switch
              value={on}
              disabled={on && shown === 1}
              onValueChange={(v) => setSettings({ deskHidden: v ? hidden.filter((x) => x !== f) : [...hidden, f] })}
              trackColor={{ true: t.brand, false: t.line }}
              thumbColor="#fff"
              accessibilityLabel={`Show ${name}`}
            />
          </View>
        );
      })}
      <Divider />
      <View style={styles.line}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">Follow the day</Text>
          <Text variant="small">Today at breakfast, dual screen through the working day, the garden in the evening and numerals at night</Text>
        </View>
        <Switch value={auto} onValueChange={(deskAuto) => setSettings({ deskAuto })} trackColor={{ true: t.brand, false: t.line }} thumbColor="#fff" accessibilityLabel="Follow the day" />
      </View>
    </Card>
  );
}

function Panels() {
  const pair = useAppState((s) => s.settings.deskPair);
  return (
    <Card>
      <Text variant="heading">Dual screen</Text>
      <Text variant="small">On the clock, swipe each half up or down to change it.</Text>
      {([0, 1] as const).map((i) => (
        <View key={i} style={{ gap: 6 }}>
          <Text variant="label">{i ? 'Right' : 'Left'}</Text>
          <View style={styles.wrap}>
            {DESK_PANELS.map((p) => (
              <Pill key={p} title={PANEL_NAME[p]} on={pair[i] === p} radio onPress={() => setSettings({ deskPair: i ? [pair[0], p] : [p, pair[1]] })} />
            ))}
          </View>
        </View>
      ))}
    </Card>
  );
}

function Cities() {
  const chosen = useAppState((s) => s.settings.deskCity);
  const picked = useAppState((s) => s.settings.deskCities);
  const [asking, setAsking] = useState<'home' | 'more' | null>(null);
  const home = homeCity(chosen);
  const cities = picked.flatMap((id) => cityOf(id) ?? []);
  const pick = (c: City) => {
    if (asking === 'home') setSettings({ deskCity: c.id });
    else setSettings({ deskCities: [...picked, c.id] });
    setAsking(null);
  };
  return (
    <Card>
      <Text variant="heading">Earth</Text>
      <Row icon="pin" title={home?.name ?? 'Your city'} detail="Your city, for sunrise and sunset. Worked out on the phone, without your location." onPress={() => setAsking(asking === 'home' ? null : 'home')} right={<Text variant="bodyStrong" color="accentText">{home ? 'Change' : 'Choose'}</Text>} />
      {asking === 'home' && <CitySearch skip={home ? [home.id] : []} onPick={pick} />}
      <Divider />
      <Text variant="label">World clocks</Text>
      <View style={styles.wrap}>
        {cities.map((c) => (
          <Pill key={c.id} title={c.name} remove onPress={() => setSettings({ deskCities: picked.filter((x) => x !== c.id) })} />
        ))}
        {cities.length < MAX_CITIES && <Pill title="Add a city" add on={asking === 'more'} onPress={() => setAsking(asking === 'more' ? null : 'more')} />}
      </View>
      {asking === 'more' && <CitySearch skip={home ? [home.id, ...picked] : picked} onPick={pick} />}
    </Card>
  );
}

function CitySearch({ skip, onPick }: { skip: string[]; onPick: (c: City) => void }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const all = CITIES.filter((c) => !skip.includes(c.id) && (!q || c.name.toLowerCase().includes(q) || c.tz.toLowerCase().includes(q)));
  return (
    <View style={{ gap: 10 }}>
      <Input value={query} onChangeText={setQuery} placeholder="Search cities" accessibilityLabel="Search cities" autoCorrect={false} />
      <View style={styles.wrap}>
        {all.slice(0, 12).map((c) => (
          <Pill key={c.id} title={c.name} onPress={() => onPick(c)} />
        ))}
      </View>
      {all.length === 0 && <Text variant="small">Not on the list. Pick a large city near it.</Text>}
    </View>
  );
}

function Dates() {
  const t = useTheme();
  const today = useToday();
  const dates = useAppState((s) => s.settings.deskDates);
  const [title, setTitle] = useState('');
  const [day, setDay] = useState<string | undefined>();
  const [adding, setAdding] = useState(false);
  const sorted = [...dates].sort((a, b) => a.day.localeCompare(b.day));
  const add = () => {
    if (!title.trim() || !day) return;
    setSettings({ deskDates: [...dates, { id: newId(), title: title.trim().slice(0, 80), day, from: today }] });
    setTitle('');
    setDay(undefined);
    setAdding(false);
  };
  return (
    <Card>
      <Text variant="heading">Countdown</Text>
      <Text variant="small">Days left to a paper, a workshop or a birthday. Tasks with a later date count down by themselves.</Text>
      {sorted.map((x) => {
        const left = daysBetween(today, x.day);
        return (
          <View key={x.id} style={styles.line}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{x.title}</Text>
              <Text variant="small">{`${longDate(fromKey(x.day))}, ${left < 0 ? 'over' : left === 0 ? 'today' : left === 1 ? '1 day left' : `${left} days left`}`}</Text>
            </View>
            <Pressable hitSlop={12} onPress={() => (tap(), setSettings({ deskDates: dates.filter((d) => d.id !== x.id) }))} accessibilityRole="button" accessibilityLabel={`Remove ${x.title}`}>
              <Icon name="trash" color={t.textSecondary} size={20} />
            </Pressable>
          </View>
        );
      })}
      {adding ? (
        <View style={{ gap: 12 }}>
          <Input value={title} onChangeText={setTitle} placeholder="What is coming?" accessibilityLabel="What is coming" maxLength={80} />
          <MonthCalendar selected={day} onSelect={(d) => d >= today && setDay(d)} compact />
          <Text variant="small">{day ? longDate(fromKey(day)) : 'Pick the day.'}</Text>
          <Button title="Save date" onPress={add} disabled={!title.trim() || !day} />
          <Button title="Cancel" kind="quiet" onPress={() => setAdding(false)} />
        </View>
      ) : (
        dates.length < MAX_DATES && <Button title="Add a date" kind="secondary" icon="plus" onPress={() => setAdding(true)} />
      )}
    </Card>
  );
}

function Photos() {
  const photos = useDeskPhotos();
  const [failed, setFailed] = useState(false);
  return (
    <Card>
      <Text variant="heading">Photos</Text>
      <Text variant="small">{`They fill the screen behind the time, a new one every ten minutes. Copied into Daybloom on this phone, and never into a backup or the screen saver. ${photos.length ? 'Tap one to remove it.' : ''}`}</Text>
      {photos.length > 0 && (
        <View style={styles.wrap}>
          {photos.map((uri, i) => (
            <Pressable key={uri} onPress={() => (tap(), removePhoto(uri))} accessibilityRole="button" accessibilityLabel={`Remove photo ${i + 1}`}>
              <Image source={{ uri }} style={styles.photo} />
              <View style={styles.cross}>
                <Icon name="close" color="#FFFFFF" size={13} />
              </View>
            </Pressable>
          ))}
        </View>
      )}
      {failed && <Text variant="small">The pictures could not be copied. Is the phone full?</Text>}
      {photos.length < MAX_PHOTOS && <Button title={photos.length ? 'Add photos' : 'Choose photos'} kind="secondary" icon="image" onPress={() => void addPhotos().then(() => setFailed(false), () => setFailed(true))} />}
    </Card>
  );
}

const FIELDS = [
  { key: 'name', label: 'Name', hint: 'Your name' },
  { key: 'role', label: 'What you do', hint: 'Researcher and trainer' },
  { key: 'place', label: 'Where', hint: 'University, office or shop' },
  { key: 'email', label: 'Email', hint: 'Only if visitors may have it' },
  { key: 'phone', label: 'Phone', hint: 'Only if visitors may have it' },
] as const;

function MyCard() {
  const t = useTheme();
  const saved = useAppState((s) => s.settings.deskCard);
  // Typed here and saved with the button, so half a web address never shows on the clock.
  const [draft, setDraft] = useState<DeskCard | null>(null);
  const [seen, setSeen] = useState(0);
  if (!draft) {
    const codes = cardCodes(saved);
    const code = codes[Math.min(seen, codes.length - 1)];
    return (
      <Card>
        <Text variant="heading">My card</Text>
        <Text variant="small">Your name and a QR code for visitors, students or a room full of people. During a class break it also stands beside the timer.</Text>
        {hasCard(saved) && code && (
          <View style={{ alignItems: 'center', gap: 10 }}>
            <Text variant="bodyStrong">{saved.name}</Text>
            <CodeCard data={code.data} size={168} caption={code.hint} night={false} />
            <View style={styles.wrap}>
              {codes.map((x, i) => (
                <Pill key={`${i}${x.label}`} title={x.label} on={x === code} radio onPress={() => setSeen(i)} />
              ))}
            </View>
          </View>
        )}
        <Button title={hasCard(saved) ? 'Edit card' : 'Make my card'} kind="secondary" icon="people" onPress={() => setDraft(saved)} />
        {!hasCard(saved) && <Button title="Start from the example" kind="quiet" onPress={() => setDraft(EXAMPLE_CARD)} />}
      </Card>
    );
  }
  const links = [...draft.links, ...Array.from({ length: Math.max(0, 1 - draft.links.length) }, () => ({ label: '', url: '' }))];
  const setLink = (i: number, patch: object) => setDraft({ ...draft, links: links.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
  const bad = links.filter((l) => l.url.trim() && !cleanUrl(l.url));
  const clean = cleanCard(draft);
  return (
    <Card>
      <Text variant="heading">My card</Text>
      {FIELDS.map((f) => (
        <View key={f.key} style={{ gap: 4 }}>
          <Text variant="label">{f.label}</Text>
          <Input
            value={draft[f.key]}
            onChangeText={(v) => setDraft({ ...draft, [f.key]: v })}
            placeholder={f.hint}
            accessibilityLabel={f.label}
            maxLength={120}
            autoCapitalize={f.key === 'email' ? 'none' : 'words'}
            keyboardType={f.key === 'email' ? 'email-address' : f.key === 'phone' ? 'phone-pad' : 'default'}
          />
        </View>
      ))}
      {links.map((l, i) => (
        <View key={i} style={{ gap: 6 }}>
          <Text variant="label">{`Link ${i + 1}`}</Text>
          <Input value={l.url} onChangeText={(url) => setLink(i, { url })} placeholder="example.com" accessibilityLabel={`Address of link ${i + 1}`} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={300} />
          {!!l.url.trim() && !cleanUrl(l.url) ? (
            <Text variant="small" style={{ color: t.danger }}>
              This is not a web address yet.
            </Text>
          ) : (
            <Input value={l.label} onChangeText={(label) => setLink(i, { label })} placeholder={cleanUrl(l.url) ? hostOf(cleanUrl(l.url)!) : 'Website'} accessibilityLabel={`Name of link ${i + 1}`} maxLength={24} />
          )}
        </View>
      ))}
      {links.length < MAX_LINKS && <Button title="Another link" kind="quiet" icon="plus" onPress={() => setDraft({ ...draft, links: [...links, { label: '', url: '' }] })} />}
      {!hasCard(clean) && <Text variant="small">A card needs a name, and a link, an email or a phone number.</Text>}
      <Button
        title="Save card"
        disabled={bad.length > 0 || !hasCard(clean)}
        onPress={() => {
          setSettings({ deskCard: clean });
          setDraft(null);
        }}
      />
      <Button title="Cancel" kind="quiet" onPress={() => setDraft(null)} />
      <Text variant="caption">Saved on this phone. Whoever scans the code gets only what is in it.</Text>
    </Card>
  );
}

function Saver() {
  const t = useTheme();
  if (!screenSaverSupported) return null;
  return (
    <Card>
      <Row
        icon="bolt"
        title="Start by itself on the charger"
        detail="Choose Daybloom as the phone's screen saver. The clock then comes up while charging, even with the app closed. It shows the face you used last (Flower, Dual screen, Earth or Numerals), never task names. A touch puts it away."
        onPress={() => {
          if (!openScreenSaverSettings()) Alert.alert('No screen saver page', 'Look for "Screen saver" in your phone settings, under Display. Some phones do not have one.');
        }}
        right={<Icon name="arrow" color={t.textMuted} size={18} />}
      />
    </Card>
  );
}

function Pill({ title, on, radio, add, remove, onPress }: { title: string; on?: boolean; radio?: boolean; add?: boolean; remove?: boolean; onPress: () => void }) {
  const t = useTheme();
  const color = on ? t.brandText : t.text;
  return (
    <Tappable
      onPress={onPress}
      radius={Radius.pill}
      accessibilityRole={radio ? 'radio' : 'button'}
      accessibilityState={radio ? { checked: !!on } : undefined}
      accessibilityLabel={remove ? `Remove ${title}` : title}
      style={[styles.pill, { backgroundColor: on ? t.brand : t.surfaceAlt }]}>
      {add && <Icon name="plus" color={color} size={16} />}
      <Text variant="bodySm" strong={on} style={{ color }}>
        {title}
      </Text>
      {remove && <Icon name="close" color={t.textSecondary} size={14} />}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  arrows: { width: 32, alignItems: 'center' },
  arrow: { width: 32, height: 28, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-90deg' }] },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photo: { width: 76, height: 76, borderRadius: 14 },
  cross: { position: 'absolute', right: 5, top: 5, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 16 },
});
