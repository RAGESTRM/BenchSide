package com.benchside.app;

import android.content.Context;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Crisp button haptics. @capacitor/haptics' "impact" is a 43-60 ms buzz, which feels
 * mushy and is easy to miss on a light setting. Android's predefined effects are the
 * short, tuned clicks the system keyboard uses:
 *   tap  -> EFFECT_CLICK        (normal press, gentle)
 *   tick -> EFFECT_TICK         (repeats while a stepper is held, very light)
 *   long -> EFFECT_HEAVY_CLICK  (long press, sharp)
 *   on, off -> one crisp click as a switch goes over, softer for "off" (Android 11 and newer; else EFFECT_CLICK)
 * Phones older than Android 10 fall back to a short one-shot vibration.
 */
@CapacitorPlugin(name = "BenchHaptics")
public class BenchHapticsPlugin extends Plugin {

    private Vibrator vibrator() {
        Context c = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager m = (VibratorManager) c.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return m == null ? null : m.getDefaultVibrator();
        }
        return legacyVibrator(c);
    }

    @SuppressWarnings("deprecation")
    private Vibrator legacyVibrator(Context c) {
        return (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
    }

    @SuppressWarnings("deprecation")
    @PluginMethod
    public void play(PluginCall call) {
        String kind = call.getString("kind", "tap");
        try {
            Vibrator v = vibrator();
            if (v != null && v.hasVibrator()) {
                boolean flip = "on".equals(kind) || "off".equals(kind);
                if (flip && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                        && v.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_CLICK)) {
                    v.vibrate(VibrationEffect.startComposition()
                        .addPrimitive(VibrationEffect.Composition.PRIMITIVE_CLICK, "on".equals(kind) ? 0.7f : 0.45f)
                        .compose());
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    int effect = "long".equals(kind) ? VibrationEffect.EFFECT_HEAVY_CLICK
                        : "tick".equals(kind) ? VibrationEffect.EFFECT_TICK
                        : VibrationEffect.EFFECT_CLICK;
                    v.vibrate(VibrationEffect.createPredefined(effect));
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    long ms = "long".equals(kind) ? 30 : "tick".equals(kind) ? 5 : 10;
                    int amp = "long".equals(kind) ? 255 : "tick".equals(kind) ? 80 : 140;
                    v.vibrate(VibrationEffect.createOneShot(ms, amp));
                } else {
                    v.vibrate("long".equals(kind) ? 30 : 10);
                }
            }
        } catch (Exception ignored) {
            // Haptics are a nicety: never fail the tap because of them.
        }
        call.resolve();
    }
}
