package online.draran.daybloom.standby

import android.app.AlarmManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class DaybloomStandbyModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.AppContextLost()

  override fun definition() = ModuleDefinition {
    Name("DaybloomStandby")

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
