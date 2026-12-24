package android.os;

public class Vibrator { public static int on = 0; public boolean hasVibrator() { return true; } public void vibrate(VibrationEffect e, android.media.AudioAttributes a) { on++; } public void vibrate(VibrationEffect e) {} public void vibrate(long m) {} public void vibrate(long[] t, int r) { on++; } public void cancel() { on = 0; } }
