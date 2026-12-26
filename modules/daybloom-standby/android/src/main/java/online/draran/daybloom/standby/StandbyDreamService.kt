package online.draran.daybloom.standby

import android.service.dreams.DreamService
import android.util.Log
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.interfaces.fabric.ReactSurface
import java.lang.ref.WeakReference

/**
 * Daybloom's clock as the phone's screen saver. It draws the "DaybloomStandby" component
 * (src/components/desk/screen-saver.tsx) without an activity, so it also runs with the app closed.
 * It is not interactive: any touch puts it away, and nothing in the app can be reached from it.
 */
class StandbyDreamService : DreamService() {
  private var host: ReactHost? = null
  private var surface: ReactSurface? = null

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
    // JavaScript timers stand still until the host is resumed; there is no activity to do it here.
    host?.onHostResume(null)
  }

  override fun onDreamingStopped() {
    val react = host
    // If the app itself has come to the front meanwhile, it is the one in charge.
    if (react != null && react.currentReactContext?.currentActivity == null) react.onHostPause()
    super.onDreamingStopped()
  }

  fun dim(on: Boolean) {
    isScreenBright = !on
    dim(window, on)
  }

  override fun onDetachedFromWindow() {
    if (current?.get() === this) current = null
    surface?.stop()
    surface = null
    host = null
    super.onDetachedFromWindow()
  }

  companion object {
    /** The one on the screen, for the module's dim(). */
    @Volatile var current: WeakReference<StandbyDreamService>? = null
  }
}
