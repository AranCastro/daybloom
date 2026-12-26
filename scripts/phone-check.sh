#!/usr/bin/env bash
# Used by .github/workflows/phone-check.yml: bash scripts/phone-check.sh <apk> <folder for pictures>
set -euo pipefail
APK=$1
OUT=$2
APP=online.draran.daybloom
DREAM=$APP/$APP.standby.StandbyDreamService
mkdir -p "$OUT"
FAILED=0

# What the open window holds: sizes and places of its views, to explain an empty screen.
layout() {
  adb shell dumpsys activity "$APP/.MainActivity" 2> /dev/null | grep -E "ReactSurfaceView|ReactRootView|HorizontalScrollView" -A14 | cut -c1-150 | head -70 || true
}
# A black screen packs into almost nothing; every picture here should show something.
shot() {
  adb exec-out screencap -p > "$OUT/$1.png"
  local size
  size=$(stat -c %s "$OUT/$1.png")
  echo "$1: $size bytes"
  if [ "$size" -lt 30000 ]; then
    echo "::error::Nothing on the screen: $1"
    adb shell dumpsys window | grep -E "mCurrentFocus|mRotation=|cur=" | head -5
    layout
    FAILED=1
  fi
}
alive() {
  if ! adb shell pidof "$APP" > /dev/null; then
    echo "::error::Daybloom is not running after: $1"
    FAILED=1
  fi
}
dreaming() {
  if ! adb shell dumpsys activity services "$APP" | grep -q StandbyDreamService; then
    echo "::error::The screen saver is not showing: $1"
    adb shell dumpsys dreams | head -40
    FAILED=1
  fi
}

# Starting a screen saver from here needs a root shell, which the google_apis image allows.
adb root
sleep 3
adb wait-for-device

adb install -r "$APK"
adb shell settings put system screen_off_timeout 600000
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb logcat -c

# The app itself, then the desk clock through its link, face by face.
adb shell am start -W -a android.intent.action.VIEW -d "daybloom://desk-clock" "$APP"
sleep 14
shot 01-clock
alive "opening the desk clock"
SIZE=$(adb shell dumpsys window displays | grep -o 'cur=[0-9]*x[0-9]*' | head -1 | cut -d= -f2)
W=${SIZE%x*}
H=${SIZE#*x}
for i in 02 03 04 05 06 07 08 09 10 11 12 13; do
  adb shell input swipe $((W * 85 / 100)) $((H * 12 / 100)) $((W * 15 / 100)) $((H * 12 / 100)) 250
  sleep 4
  shot "$i-clock"
done
alive "swiping through the faces"

# Opened again, it comes back on the last face it showed, once the phone has turned on its side.
adb shell am force-stop "$APP"
sleep 2
adb shell am start -W -a android.intent.action.VIEW -d "daybloom://desk-clock" "$APP"
sleep 12
shot 13b-opened-again

# The screen saver, first over the open app and then with the app closed.
adb shell settings put secure screensaver_enabled 1
adb shell settings put secure screensaver_components "$DREAM"
adb shell cmd dreams start-dreaming || adb shell am start -n com.android.systemui/.Somnambulator
sleep 12
shot 14-saver-app-open
dreaming "with the app open"
adb shell cmd dreams stop-dreaming || adb shell input keyevent KEYCODE_WAKEUP
sleep 4
alive "the screen saver closed"
shot 15-after-saver
sleep 6
shot 15b-after-saver-untouched
# The app it covered goes on: swipe back to the time and see its minute change.
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
  adb shell input swipe $((W * 15 / 100)) $((H * 12 / 100)) $((W * 85 / 100)) $((H * 12 / 100)) 250
  sleep 2
done
shot 16-clock-after-saver
sleep 62
shot 17-clock-a-minute-later
alive "a minute on the clock after the screen saver"

adb shell am force-stop "$APP"
sleep 2
adb shell cmd dreams start-dreaming || adb shell am start -n com.android.systemui/.Somnambulator
sleep 14
shot 18-saver-app-closed
dreaming "with the app closed"
# Its minute must move on: JavaScript timers run without an activity.
sleep 62
shot 19-saver-a-minute-later
adb shell cmd dreams stop-dreaming || adb shell input keyevent KEYCODE_WAKEUP
sleep 3
adb shell am start -W -a android.intent.action.VIEW -d "daybloom://desk-setup" "$APP"
sleep 8
shot 20-setup
alive "opening the app after the screen saver"

adb logcat -d > "$OUT/log.txt"
if grep -E "FATAL EXCEPTION|Fatal signal|E ReactNativeJS|E DaybloomStandby" "$OUT/log.txt" > "$OUT/errors.txt"; then
  echo "::error::Errors in the phone's log"
  grep -E -A25 "FATAL EXCEPTION|Fatal signal|E ReactNativeJS|E DaybloomStandby" "$OUT/log.txt" | head -80
  FAILED=1
fi
exit $FAILED
