package com.benchside.app;

import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import org.json.JSONObject;

/**
 * Makes the sound. A short foreground service that Android lets an exact alarm start, so it rings in full with the app closed or
 * the phone locked, at alarm volume. There is one ring however many alarms are due; each keeps its own notification.
 */
public class BenchRingService extends Service {

    private static final int RATE = 22050;
    /** {frequency, start s, length s, wave (0 sine, 1 square, 2 triangle), loudness}: the notes of docs/js/kit.js (SOUNDS). */
    static final double[][] BEEPS = { { 880, 0, 0.22, 1, 0.18 }, { 880, 0.32, 0.22, 1, 0.18 }, { 880, 0.64, 0.22, 1, 0.18 } };
    static final double[][] CHIME = { { 784, 0, 0.45, 0, 0.35 }, { 1175, 0.22, 0.6, 0, 0.3 } };
    static final double[][] PULSE = { { 988, 0, 0.09, 2, 0.32 }, { 988, 0.14, 0.09, 2, 0.32 }, { 988, 0.28, 0.09, 2, 0.32 }, { 988, 0.42, 0.09, 2, 0.32 } };
    static final double[][] SOFT = { { 520, 0, 0.45, 0, 0.3 }, { 520, 0.6, 0.45, 0, 0.3 } };

    private static volatile String ringing;
    private final Handler clock = new Handler(Looper.getMainLooper());
    private AudioTrack track;
    private AudioFocusRequest focus;

    static boolean isRinging(String key) {
        return key != null && key.equals(ringing);
    }

    /** False when Android refuses, so the caller can fall back to a notification that rings by itself. */
    static boolean start(Context c, String key) {
        try {
            Intent i = new Intent(c, BenchRingService.class).putExtra(BenchAlarms.KEY, key);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) c.startForegroundService(i);
            else c.startService(i);
            return true;
        } catch (RuntimeException e) {
            return false;
        }
    }

    static void end(Context c) {
        ringing = null;
        try {
            c.stopService(new Intent(c, BenchRingService.class));
        } catch (RuntimeException ignored) {
            // not running
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String key = intent == null ? null : intent.getStringExtra(BenchAlarms.KEY);
        JSONObject e = key == null ? null : BenchAlarms.get(this, key);
        if (e == null) e = new JSONObject();
        String k = key == null ? "ring" : key;
        BenchAlarms.channels(this);
        String before = ringing;
        boolean cue = e.optBoolean("cue"), beside = cue && before != null; // a cue never cuts a ring short
        if (before != null && !before.equals(k)) {
            // Two at once: one ring, and each keeps a notification of its own.
            detach();
            JSONObject first = BenchAlarms.get(this, before);
            if (!beside && first != null) BenchAlarms.notes(this).notify(BenchAlarms.id(before), BenchAlarms.ringing(this, before, first, BenchAlarms.RING));
            if (beside) {
                BenchAlarms.notes(this).notify(BenchAlarms.id(k), BenchAlarms.ringing(this, k, e, BenchAlarms.RING));
                clock.postDelayed(() -> BenchAlarms.notes(this).cancel(BenchAlarms.id(k)), 8000);
            }
        }
        String front = beside ? before : k;
        JSONObject shown = beside ? BenchAlarms.get(this, before) : e;
        if (!foreground(front, shown == null ? e : shown)) {
            BenchAlarms.notes(this).notify(BenchAlarms.id(k), BenchAlarms.ringing(this, k, e, BenchAlarms.LOUD));
            ringing = null;
            stopSelf();
            return START_NOT_STICKY;
        }
        if (beside) return START_NOT_STICKY;
        if (key == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        ringing = k;
        JSONObject p = BenchAlarms.prefs(this);
        long ms = cue ? 1600 : Math.max(5, Math.min(300, p.optInt("seconds", 45))) * 1000L;
        clock.removeCallbacksAndMessages(null);
        silence();
        sound(p, cue);
        clock.postDelayed(() -> finished(cue), ms);
        return START_NOT_STICKY;
    }

    /** Android 14 has a kind of service meant for alarms (systemExempted, for apps that may set exact ones); before that it is media playback. */
    private boolean foreground(String key, JSONObject e) {
        android.app.Notification n = BenchAlarms.ringing(this, key, e, BenchAlarms.RING);
        int[] kinds = Build.VERSION.SDK_INT >= 34 ? new int[] { 1024 /* FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED */, 2 } : new int[] { 2 /* FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK */ };
        for (int kind : kinds) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) startForeground(BenchAlarms.id(key), n, kind);
                else startForeground(BenchAlarms.id(key), n);
                return true;
            } catch (RuntimeException refused) {
                // try the next kind
            }
        }
        return false;
    }

    /** Nobody stopped it: the notification stays, without sound, and says when it rang. */
    private void finished(boolean cue) {
        String k = ringing;
        ringing = null;
        silence();
        detach();
        JSONObject e = k == null ? null : BenchAlarms.get(this, k);
        if (k != null) {
            NotificationManager n = BenchAlarms.notes(this);
            if (cue || e == null) n.cancel(BenchAlarms.id(k));
            else {
                n.cancel(BenchAlarms.id(k));
                n.notify(BenchAlarms.id(k), BenchAlarms.quiet(this, k, e, "Rang at " + BenchAlarms.clock(this, e.optLong("at"))));
            }
        }
        stopSelf();
    }

    @SuppressWarnings("deprecation")
    private void detach() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) stopForeground(STOP_FOREGROUND_DETACH);
        else stopForeground(false);
    }

    @Override
    public void onDestroy() {
        clock.removeCallbacksAndMessages(null);
        silence();
        super.onDestroy();
    }

    /* ---- sound and vibration ---- */

    private AudioManager audio() {
        return (AudioManager) getSystemService(Context.AUDIO_SERVICE);
    }

    private void sound(JSONObject p, boolean cue) {
        AudioManager am = audio();
        boolean mute = !p.optBoolean("onSilent", true) && am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL;
        String name = p.optString("sound", "beeps");
        AudioAttributes how = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        if (p.optBoolean("vibrate", true) && (!mute || am.getRingerMode() == AudioManager.RINGER_MODE_VIBRATE)) vibrate(how, cue);
        if (mute || "off".equals(name)) return;
        try {
            if (am != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(how).build();
                am.requestAudioFocus(focus);
            }
            short[] pcm = wave(name);
            track = new AudioTrack(how, new AudioFormat.Builder().setSampleRate(RATE).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build(), pcm.length * 2, AudioTrack.MODE_STATIC, AudioManager.AUDIO_SESSION_ID_GENERATE);
            track.write(pcm, 0, pcm.length);
            if (!cue) track.setLoopPoints(0, pcm.length, -1);
            track.play();
        } catch (RuntimeException e) {
            silence();
            String k = ringing;
            JSONObject x = k == null ? null : BenchAlarms.get(this, k);
            if (x != null) BenchAlarms.notes(this).notify(BenchAlarms.id(k) ^ 1, BenchAlarms.ringing(this, k, x, BenchAlarms.LOUD));
        }
    }

    /** One round of a sound. The page plays quietly to suit headphones; here the notes fill the alarm volume the person has set. */
    static short[] wave(String name) {
        double[][] notes = "chime".equals(name) ? CHIME : "pulse".equals(name) ? PULSE : "soft".equals(name) ? SOFT : BEEPS;
        double loop = "chime".equals(name) ? 1.6 : "pulse".equals(name) ? 1.2 : "soft".equals(name) ? 2 : 1.4;
        double[] mix = new double[(int) (loop * RATE)];
        double top = 1e-9;
        for (double[] n : notes) {
            int from = (int) (n[1] * RATE), len = (int) (n[2] * RATE);
            for (int i = 0; i < len && from + i < mix.length; i++) {
                double t = i / (double) RATE, ph = (t * n[0]) % 1, up = 0.015;
                double env = t < up ? Math.pow(10, 4 * (t / up - 1)) : Math.pow(10, -4 * (t - up) / (n[2] - up));
                double w = n[3] == 1 ? (ph < 0.5 ? 1 : -1) : n[3] == 2 ? 1 - 4 * Math.abs(ph - 0.5) : Math.sin(2 * Math.PI * ph);
                mix[from + i] += n[4] * env * w;
                top = Math.max(top, Math.abs(mix[from + i]));
            }
        }
        double gain = ("soft".equals(name) ? 0.55 : 0.92) * 32767 / top;
        short[] out = new short[mix.length];
        for (int i = 0; i < out.length; i++) out[i] = (short) (mix[i] * gain);
        return out;
    }

    @SuppressWarnings("deprecation")
    private Vibrator vibrator() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager m = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return m == null ? null : m.getDefaultVibrator();
        }
        return (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
    }

    @SuppressWarnings("deprecation")
    private void vibrate(AudioAttributes how, boolean cue) {
        Vibrator v = vibrator();
        if (v == null || !v.hasVibrator()) return;
        long[] beat = cue ? new long[] { 0, 200, 100, 200 } : new long[] { 0, 350, 180, 350, 900 };
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) v.vibrate(VibrationEffect.createWaveform(beat, cue ? -1 : 0), how);
            else v.vibrate(beat, cue ? -1 : 0);
        } catch (RuntimeException ignored) {
            // the sound is what matters
        }
    }

    private void silence() {
        if (track != null) {
            try {
                track.pause();
                track.flush();
            } catch (RuntimeException ignored) {
                // it never started
            }
            track.release();
            track = null;
        }
        if (focus != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AudioManager am = audio();
            if (am != null) am.abandonAudioFocusRequest(focus);
            focus = null;
        }
        Vibrator v = vibrator();
        if (v != null) v.cancel();
    }
}
