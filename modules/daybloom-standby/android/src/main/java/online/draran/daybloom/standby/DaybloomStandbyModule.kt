package online.draran.daybloom.standby

import android.app.AlarmManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.view.Window
import android.view.WindowManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class DaybloomStandbyModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.AppContextLost()

  private val light = RoomLight { dark -> sendEvent("onRoomLight", mapOf("dark" to dark)) }

  override fun definition() = ModuleDefinition {
    Name("DaybloomStandby")

    /** { dark: Boolean }, when the room turns dark or light. It is taken as light until told otherwise. */
    Events("onRoomLight")
    OnStartObserving("onRoomLight") { light.start(context) }
    OnStopObserving("onRoomLight") { light.stop() }
    OnDestroy { light.stop() }

    /** True while the screen saver runs: the app then looks active, although nobody has opened it. */
    Function("isDreaming") { StandbyDreamService.dreaming }

    /** Turns the screen down for the night, or gives it back to the phone. For this window only; no permission needed. */
    Function("dim") { on: Boolean, saver: Boolean ->
      if (saver) {
        StandbyDreamService.current?.get()?.let { dream -> dream.window?.decorView?.post { dream.dim(on) } }
      } else {
        appContext.currentActivity?.let { activity -> activity.runOnUiThread { dim(activity.window, on) } }
      }
      Unit
    }

    /** When the next alarm set in the phone's clock app rings, in ms since 1970. Needs no permission. */
    Function("nextAlarm") {
      val alarms = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
      alarms?.nextAlarmClock?.triggerTime?.toDouble()
    }

    /** Opens the system page where a screen saver is chosen. False if this phone has none. */
    Function("openScreenSaverSettings") {
      try {
        context.startActivity(Intent(Settings.ACTION_DREAM_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        true
      } catch (e: ActivityNotFoundException) {
        false
      }
    }
  }
}

/** Low enough for a bedroom, and still readable. */
private const val NIGHT_BRIGHTNESS = 0.04f

internal fun dim(window: Window?, on: Boolean) {
  val w = window ?: return
  w.attributes = w.attributes.apply {
    screenBrightness = if (on) NIGHT_BRIGHTNESS else WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
  }
}
