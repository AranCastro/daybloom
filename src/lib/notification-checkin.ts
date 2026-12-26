/**
 * Checking in from the daily reminder's buttons. On Android the button runs this in the
 * background (expo-task-manager), so the app does not open; when the app is already open,
 * the notification response listener in the root layout calls the same function.
 */
import * as Notifications from 'expo-notifications';

import { dayKey } from '@/lib/dates';
import { flowerOf } from '@/lib/flowers';
import { readItem, writeItem } from '@/lib/kv';
import { moodOf } from '@/lib/moods';
import { CHECKIN_ACTIONS, notifyCheckinNoted, ROUTINE_DONE, ROUTINE_NOT_DONE, TASK_TOMORROW } from '@/lib/reminders';
import { syncDailyNow } from '@/lib/routine-sync';
import { parseInstanceId, taskIdFromReminder } from '@/lib/routines';
import { awardBadges, ensureRoutines, flushState, getState, markNotDone, putOffTask, recordMood, reloadState, setSlotMark, toggleTask } from '@/lib/store';

export const NOTIFICATION_TASK = 'daybloom-notification-action';

const HANDLED_KEY = 'daybloom.checkin-actions.v1';
/** A mood tapped on the evening reminder this soon after midnight is filed under the evening's day. */
const LATE_ANSWER_MS = 6 * 3_600_000;
/** Enough to cover a few days of reminders; older keys can never come back. */
const HANDLED_MAX = 20;

/**
 * Marks one button press on one delivered reminder as handled; false if it already was.
 * On Android a button pressed while the app is in the background but alive runs the background
 * task and the in-app listener, so both call handleCheckinAction for the same press. The daily
 * reminder reuses its identifier every day, so the delivery time is part of the key.
 * Synchronous (the kv store is), so the second caller always sees the first one's mark.
 */
export function claimAction(actionId: string, notificationId?: string, date?: number): boolean {
  const key = `${notificationId ?? ''}:${date ?? ''}:${actionId}`;
  let handled: string[] = [];
  try {
    const raw = readItem(HANDLED_KEY);
    handled = raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    handled = [];
  }
  if (handled.includes(key)) return false;
  writeItem(HANDLED_KEY, JSON.stringify([key, ...handled].slice(0, HANDLED_MAX)));
  return true;
}

/** Returns true when the action was a mood button and the check-in was saved. */
export async function handleCheckinAction(actionId: string, notificationId?: string, date?: number): Promise<boolean> {
  const action = CHECKIN_ACTIONS.find((a) => a.id === actionId);
  if (!action) return false;
  if (!claimAction(actionId, notificationId, date)) return false;
  reloadState();
  const before = getState().garden.length;
  // Last night's reminder answered just after midnight still counts for the day it was sent.
  const sent = date ? new Date(date) : null;
  const day = sent && dayKey(sent) < dayKey() && Date.now() - sent.getTime() < LATE_ANSWER_MS ? dayKey(sent) : undefined;
  await recordMood(action.mood, day);
  awardBadges();
  const grew = getState().garden.length > before ? flowerOf(getState().garden[0].flower).name : undefined;
  if (notificationId) await Notifications.dismissNotificationAsync(notificationId).catch(() => undefined);
  await notifyCheckinNoted(moodOf(action.mood)?.label ?? 'Checked in', grew);
  await syncDailyNow();
  return true;
}

/**
 * The Done and Not done buttons on a routine reminder (and Done and Tomorrow on a one-time task's): tick that routine task (and grow its flower), or record it as not done, without
 * opening the app. Returns true when the action was a routine Done press that was handled.
 */
export async function handleRoutineAction(actionId: string, notificationId?: string, date?: number): Promise<boolean> {
  if (actionId !== ROUTINE_DONE && actionId !== ROUTINE_NOT_DONE && actionId !== TASK_TOMORROW) return false;
  const taskId = taskIdFromReminder(notificationId);
  if (!taskId || !claimAction(actionId, notificationId, date)) return false;
  reloadState();
  // The reminder may arrive before the app has added today's routine tasks.
  ensureRoutines();
  const task = getState().tasks.find((t) => t.id === taskId);
  if (task && actionId === TASK_TOMORROW) putOffTask(taskId);
  else if (task && actionId === ROUTINE_NOT_DONE) markNotDone(taskId);
  else if (task && !task.done) {
    toggleTask(taskId);
    awardBadges();
  } else if (!task) {
    // Pressed late: the next time of day (or a new day) has already replaced this task. The answer
    // still goes into the routine's history for that day and time.
    const slot = parseInstanceId(taskId);
    if (slot && getState().routines.some((r) => r.id === slot.routineId)) {
      setSlotMark(slot.routineId, slot.day, slot.slot, actionId === ROUTINE_NOT_DONE ? 'missed' : 'done');
    }
  }
  flushState();
  if (notificationId) await Notifications.dismissNotificationAsync(notificationId).catch(() => undefined);
  return true;
}

/** Any button on a Daybloom notification: a mood on the daily reminder, or Done or Not done on a routine. */
export async function handleNotificationAction(actionId: string, notificationId?: string, date?: number): Promise<boolean> {
  return (await handleCheckinAction(actionId, notificationId, date)) || (await handleRoutineAction(actionId, notificationId, date));
}
