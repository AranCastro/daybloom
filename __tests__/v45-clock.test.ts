/** The bedside parts of the desk clock: the night look, photos taking turns and sounds that fade. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, create } from 'react-test-renderer';
import { createElement } from 'react';

let mockLight: ((dark: boolean) => void) | null = null;
jest.mock('@/lib/standby', () => ({
  watchRoomLight: (fn: (dark: boolean) => void) => {
    mockLight = fn;
    return () => {
      mockLight = null;
    };
  },
}));
jest.mock('expo-audio', () => {
  const player = { play: jest.fn(), pause: jest.fn(), replace: jest.fn(), addListener: jest.fn(), setActiveForLockScreen: jest.fn(), clearLockScreenControls: jest.fn(), loop: false, volume: 0 };
  return { __player: player, createAudioPlayer: () => player, setAudioModeAsync: jest.fn(async () => undefined) };
});
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-file-system', () => ({}));
jest.mock('@/lib/app-lock', () => ({ expectReturn: jest.fn() }));
jest.mock('@/lib/kv', () => ({ readItem: () => null, writeItem: () => undefined, removeItem: () => undefined }));

import { useNightLook } from '@/hooks/use-night-look';
import { photoAt } from '@/lib/desk-photos';
import { playForSleep, playSound, sleepVolume } from '@/lib/focus-sound';
import { SLEEP_SOUNDS, soundOf } from '@/lib/sounds';

const at = (h: number, m = 0) => new Date(2026, 11, 26, h, m);
let look: ReturnType<typeof useNightLook>;
function Probe({ now, wanted }: { now: Date; wanted: boolean }) {
  // eslint-disable-next-line react-hooks/globals -- the test reads what the hook returned
  look = useNightLook(now, wanted);
  return null;
}
async function show(now: Date, wanted = true) {
  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(createElement(Probe, { now, wanted }));
  });
  return (next: Date) => act(async () => tree.update(createElement(Probe, { now: next, wanted })));
}

describe('night look', () => {
  beforeEach(() => {
    mockLight = null;
  });
  it('follows the hours', async () => {
    const tick = await show(at(21, 59));
    expect(look.night).toBe(false);
    await tick(at(22));
    expect(look.night).toBe(true);
  });
  it('comes on in a dark room and goes with the light', async () => {
    await show(at(19));
    await act(async () => mockLight?.(true));
    expect(look.night).toBe(true);
    await act(async () => mockLight?.(false));
    expect(look.night).toBe(false);
  });
  it('drops a choice made by hand at the next change', async () => {
    const tick = await show(at(23));
    await act(async () => look.choose(false));
    expect(look.night).toBe(false);
    await tick(at(23, 30));
    expect(look.night).toBe(false);
    await tick(at(6));
    expect(look.night).toBe(false);
    await tick(at(22));
    expect(look.night).toBe(true);
  });
  it('red chosen in the evening is gone in the morning', async () => {
    const tick = await show(at(21));
    await act(async () => look.choose(true));
    await tick(at(22));
    expect(look.night).toBe(true);
    await tick(at(6));
    expect(look.night).toBe(false);
  });
  it('stays out of it when switched off, but still obeys the button', async () => {
    await show(at(23), false);
    expect(mockLight).toBeNull();
    expect(look.night).toBe(false);
    await act(async () => look.choose(true));
    expect(look.night).toBe(true);
  });
});

it('photos take turns every ten minutes', () => {
  const list = ['a', 'b', 'c'];
  const t = 600_000 * 9;
  expect([0, 1, 2, 3].map((i) => photoAt(list, t + i * 600_000))).toEqual(['a', 'b', 'c', 'a']);
  expect(photoAt(list, t + 599_999)).toBe('a');
  expect(photoAt([], t)).toBeUndefined();
});

it('a sleep sound keeps its volume and fades in its last minute', () => {
  const x = { id: 'rain', until: 1_000_000, volume: 0.6 } as const;
  expect(sleepVolume(x, 0)).toBe(0.6);
  expect(sleepVolume(x, 1_000_000 - 30_000)).toBeCloseTo(0.3);
  expect(sleepVolume(x, 1_000_001)).toBe(0);
  expect(SLEEP_SOUNDS.every((id) => soundOf(id))).toBe(true);
});

it('a sleep sound stops by itself, and a focus sound started meanwhile is left alone', async () => {
  const player = (jest.requireMock('expo-audio') as { __player: { pause: jest.Mock; volume: number; addListener: jest.Mock } }).__player;
  jest.useFakeTimers({ now: 1_000_000 });
  await playForSleep('rain', 0.6, 15);
  const status = player.addListener.mock.calls[0][1] as () => void;
  jest.setSystemTime(1_000_000 + 14.5 * 60_000);
  status();
  expect(player.volume).toBeCloseTo(0.3);
  expect(player.pause).not.toHaveBeenCalled();
  jest.setSystemTime(1_000_000 + 15 * 60_000);
  status();
  expect(player.pause).toHaveBeenCalledTimes(1);

  await playForSleep('rain', 0.6, 15);
  await playSound('wind', 0.8);
  jest.setSystemTime(1_000_000 + 40 * 60_000);
  status();
  expect(player.volume).toBe(0.8);
  expect(player.pause).toHaveBeenCalledTimes(1);
  jest.useRealTimers();
});
