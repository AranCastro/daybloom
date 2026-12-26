package online.draran.daybloom.standby

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.Looper

/**
 * Tells when the room turns dark or light, from the phone's light sensor (no permission needed).
 * The two limits lie apart and a change has to last, so a passing shadow or a car's lights do nothing.
 * The sensor reports only changes, so "it has lasted" is a delayed call and not the next reading.
 */
class RoomLight(private val onChange: (Boolean) -> Unit) : SensorEventListener {
  private val handler = Handler(Looper.getMainLooper())
  private var manager: SensorManager? = null
  private var dark = false
  private var pending: Runnable? = null

  fun start(context: Context) {
    stop()
    val sensors = context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager ?: return
    val light = sensors.getDefaultSensor(Sensor.TYPE_LIGHT) ?: return
    manager = sensors
    dark = false
    sensors.registerListener(this, light, SensorManager.SENSOR_DELAY_NORMAL, handler)
  }

  fun stop() {
    manager?.unregisterListener(this)
    manager = null
    wait(null, 0)
  }

  override fun onSensorChanged(event: SensorEvent) {
    val lux = event.values.firstOrNull() ?: return
    val next = when {
      lux < DARK_LUX -> true
      lux > LIGHT_LUX -> false
      else -> dark
    }
    if (next == dark) {
      wait(null, 0)
    } else if (pending == null) {
      wait({
        dark = next
        onChange(next)
      }, if (next) DARK_MS else LIGHT_MS)
    }
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

  private fun wait(run: (() -> Unit)?, ms: Long) {
    pending?.let(handler::removeCallbacks)
    pending = run?.let {
      Runnable {
        pending = null
        it()
      }
    }
    pending?.let { handler.postDelayed(it, ms) }
  }

  private companion object {
    const val DARK_LUX = 2f
    const val LIGHT_LUX = 10f
    const val DARK_MS = 4000L
    const val LIGHT_MS = 1500L
  }
}
