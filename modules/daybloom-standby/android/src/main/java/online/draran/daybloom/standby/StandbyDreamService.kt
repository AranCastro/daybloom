package online.draran.daybloom.standby

import android.app.Activity
import android.app.Application
import android.os.Bundle
import android.service.dreams.DreamService
import android.util.Log
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.interfaces.fabric.ReactSurface
import com.facebook.react.modules.core.DefaultHardwareBackBtnHandler
import java.lang.ref.WeakReference

/**
 * Daybloom's clock as the phone's screen saver. It draws the "DaybloomStandby" component
 * (src/components/desk/screen-saver.tsx) without an activity, so it also runs with the app closed.
 * It is not interactive: any touch puts it away, and nothing in the app can be reached from it.
 *
 * React Native has one state for the whole app, resumed or paused, and stops JavaScript timers while
 * paused. The screen saver resumes it for itself and hands it back at the end: paused, or resumed
 * with the app's own activity if that came to the front meanwhile (since Android 14 it does so
 * before the screen saver is told to stop).
 */
class StandbyDreamService : DreamService() {
  private var host: ReactHost? = null
  private var surface: ReactSurface? = null
  private var resumed = false

  private var front: WeakReference<Activity>? = null
  private val activities = object : Application.ActivityLifecycleCallbacks {
    override fun onActivityResumed(activity: Activity) {
      if (activity is DefaultHardwareBackBtnHandler) front = WeakReference(activity)
    }
    override fun onActivityPaused(activity: Activity) {
      if (front?.get() === activity) front = null
    }
    override fun onActivityCreated(activity: Activity, state: Bundle?) = Unit
    override fun onActivityStarted(activity: Activity) = Unit
    override fun onActivityStopped(activity: Activity) = Unit
    override fun onActivitySaveInstanceState(activity: Activity, state: Bundle) = Unit
    override fun onActivityDestroyed(activity: Activity) = Unit
  }

  override fun onCreate() {
    super.onCreate()
    application.registerActivityLifecycleCallbacks(activities)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    current = WeakReference(this)
    isInteractive = false
    isFullscreen = true
    isScreenBright = true
    try {
      val react = (application as ReactApplication).reactHost ?: return finish()
      val drawn = react.createSurface(this, "DaybloomStandby", null)
      host = react
      surface = drawn
      setContentView(drawn.view ?: return finish())
      drawn.start()
    } catch (e: RuntimeException) {
      Log.e("DaybloomStandby", "The screen saver could not start", e)
      finish()
    }
  }

  override fun onDreamingStarted() {
    super.onDreamingStarted()
    val react = host ?: return
    // Set first: the app lock asks for it when the app seems to become active (src/lib/app-lock.ts).
    dreaming = true
    resumed = true
    react.onHostResume(null)
  }

  override fun onDreamingStopped() {
    handBack()
    super.onDreamingStopped()
  }

  fun dim(on: Boolean) {
    isScreenBright = !on
    dim(window, on)
  }

  /** Before Android 14 this comes ahead of onDreamingStopped, so the host is kept until handBack. */
  override fun onDetachedFromWindow() {
    if (current?.get() === this) current = null
    surface?.stop()
    surface = null
    super.onDetachedFromWindow()
  }

  override fun onDestroy() {
    handBack()
    host = null
    application.unregisterActivityLifecycleCallbacks(activities)
    super.onDestroy()
  }

  private fun handBack() {
    if (!resumed) return
    resumed = false
    dreaming = false
    val react = host ?: return
    react.onHostPause()
    val activity = front?.get() ?: return
    react.onHostResume(activity, activity as? DefaultHardwareBackBtnHandler)
    // React Native measures the screen when a window is laid out. It last did so for the upright screen saver,
    // so the app under it is laid out once more, now that its own activity counts again.
    activity.window.decorView.run { post { requestLayout() } }
  }

  companion object {
    /** The one on the screen, for the module's dim(). */
    @Volatile var current: WeakReference<StandbyDreamService>? = null

    /** Whether React Native is resumed for the screen saver and not for the app. */
    @Volatile var dreaming = false
      private set
  }
}
