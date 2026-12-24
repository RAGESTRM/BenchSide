package com.benchside.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Iterator;
import java.util.List;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * BenchSide's alarms as the phone keeps them: a small saved list, one exact alarm per entry, and the notifications.
 * BenchAlarmPlugin (the app's page), BenchAlarmReceiver (the clock and the buttons) and BenchRingService (the sound)
 * all go through this class, so a stop or a snooze means the same thing wherever it came from.
 */
final class BenchAlarms {

    static final String FIRE = "com.benchside.app.FIRE", STOP = "com.benchside.app.STOP", SNOOZE = "com.benchside.app.SNOOZE";
    static final String KEY = "key", ROUTE = "benchRoute";
    static final String RING = "benchside-ring", LOUD = "benchside-ring-loud", QUIET = "benchside-quiet";
    /** Android allows 500 waiting alarms per app. A long staggered run hands over the nearest ones; the rest follow as they pass. */
    private static final int NEAREST = 60;
    private static final long LATE = 10 * 60000L, KEEP = 24 * 3600000L;

    private BenchAlarms() {}

    /* ---- the saved list: one entry per alarm, key -> what to show, when, and whether it was snoozed ---- */

    private static SharedPreferences store(Context c) {
        return c.getSharedPreferences("bench_alarms", Context.MODE_PRIVATE);
    }

    static synchronized JSONObject all(Context c) {
        try {
            return new JSONObject(store(c).getString("list", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    private static void save(Context c, JSONObject all) {
        store(c).edit().putString("list", all.toString()).apply();
    }

    static JSONObject prefs(Context c) {
        try {
            return new JSONObject(store(c).getString("prefs", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    static void savePrefs(Context c, JSONObject p) {
        store(c).edit().putString("prefs", p.toString()).apply();
    }

    static synchronized JSONObject get(Context c, String key) {
        return all(c).optJSONObject(key);
    }

    /* ---- setting and cancelling ---- */

    static synchronized void put(Context c, String key, JSONObject entry) throws JSONException {
        JSONObject all = all(c);
        all.put(key, entry);
        save(c, all);
        arm(c);
    }

    static synchronized void cancel(Context c, String key) {
        JSONObject all = all(c);
        JSONObject was = all.optJSONObject(key);
        all.remove(key);
        save(c, all);
        AlarmManager am = manager(c);
        if (am != null) am.cancel(fire(c, key));
        if (BenchRingService.isRinging(key)) stop(c, key);
        if (was != null) notes(c).cancel(id(key));
    }

    /** Sets the nearest alarms. Setting one again replaces it, so this can run at any time. */
    static synchronized void arm(Context c) {
        AlarmManager am = manager(c);
        if (am == null) return;
        JSONObject all = all(c);
        long now = System.currentTimeMillis();
        List<String> keys = new ArrayList<>();
        for (Iterator<String> i = all.keys(); i.hasNext(); ) {
            String k = i.next();
            JSONObject e = all.optJSONObject(k);
            if (e != null && !e.optBoolean("rang")) keys.add(k);
        }
        keys.sort((a, b) -> Long.compare(all.optJSONObject(a).optLong("at"), all.optJSONObject(b).optLong("at")));
        for (int i = 0; i < keys.size(); i++) {
            String k = keys.get(i);
            if (i >= NEAREST) {
                am.cancel(fire(c, k));
                continue;
            }
            long at = Math.max(now + 50, all.optJSONObject(k).optLong("at"));
            try {
                if (exact(c)) am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, open(c, k, all.optJSONObject(k))), fire(c, k));
                else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire(c, k));
            } catch (SecurityException e) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire(c, k));
            }
        }
    }

    /** After a restart or an update: set everything again. What was missed while the phone was off is shown without sound. */
    static synchronized void restore(Context c) {
        JSONObject all = all(c);
        long now = System.currentTimeMillis();
        List<String> gone = new ArrayList<>();
        for (Iterator<String> i = all.keys(); i.hasNext(); ) {
            String k = i.next();
            JSONObject e = all.optJSONObject(k);
            if (e == null || e.optBoolean("rang")) {
                gone.add(k);
            } else if (e.optLong("at") < now - LATE) {
                if (e.optLong("at") > now - KEEP && !e.optBoolean("cue")) notes(c).notify(id(k), quiet(c, k, e, "Missed while the phone was off · " + clock(c, e.optLong("at"))));
                gone.add(k);
            }
        }
        for (String k : gone) all.remove(k);
        save(c, all);
        arm(c);
    }

    /* ---- its time has come ---- */

    static synchronized void fired(Context c, String key) {
        JSONObject all = all(c);
        JSONObject e = all.optJSONObject(key);
        if (e == null || e.optBoolean("rang")) return;
        if (e.optLong("at") > System.currentTimeMillis() + 1500) { // moved meanwhile
            arm(c);
            return;
        }
        try {
            e.put("rang", true);
        } catch (JSONException x) {
            return;
        }
        long now = System.currentTimeMillis();
        List<String> old = new ArrayList<>();
        for (Iterator<String> i = all.keys(); i.hasNext(); ) {
            String k = i.next();
            JSONObject x = all.optJSONObject(k);
            if (x != null && x.optBoolean("rang") && x.optLong("at") < now - KEEP) old.add(k);
        }
        for (String k : old) all.remove(k);
        save(c, all);
        channels(c);
        if (!BenchRingService.start(c, key)) notes(c).notify(id(key), ringing(c, key, e, LOUD)); // the service was refused: the notification rings by itself
        arm(c);
    }

    /** The Stop card inside the app: every alarm that has rung is dealt with. Snoozed and waiting ones stay. */
    static synchronized void stopFromApp(Context c, String key) {
        BenchRingService.end(c);
        if (key != null) {
            notes(c).cancel(id(key));
            return;
        }
        JSONObject all = all(c);
        for (Iterator<String> i = all.keys(); i.hasNext(); ) {
            String k = i.next();
            JSONObject e = all.optJSONObject(k);
            if (e != null && e.optBoolean("rang")) notes(c).cancel(id(k));
        }
    }

    /** Silence, from the notification's Stop, from swiping it away, or from tapping it. */
    static void stop(Context c, String key) {
        BenchRingService.end(c);
        if (key != null) notes(c).cancel(id(key));
        BenchAlarmPlugin.tell("stopped", key, 0);
    }

    static synchronized void snooze(Context c, String key) {
        JSONObject all = all(c);
        JSONObject e = all.optJSONObject(key);
        BenchRingService.end(c);
        if (e == null || e.optLong("snoozeMs") <= 0) {
            notes(c).cancel(id(key));
            return;
        }
        long at = System.currentTimeMillis() + e.optLong("snoozeMs");
        try {
            e.put("at", at).put("rang", false).put("snoozed", true);
        } catch (JSONException x) {
            return;
        }
        save(c, all);
        arm(c);
        notes(c).notify(id(key), quiet(c, key, e, "Rings again at " + clock(c, at)));
        BenchAlarmPlugin.tell("snoozed", key, at);
    }

    /* ---- notifications ---- */

    static NotificationManager notes(Context c) {
        return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    }

    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager n = notes(c);
        NotificationChannel ring = new NotificationChannel(RING, "Timers and alarms", NotificationManager.IMPORTANCE_HIGH);
        ring.setDescription("What finished, with Stop and Snooze. BenchSide makes the sound itself, at alarm volume.");
        ring.setSound(null, null);
        ring.enableVibration(false);
        ring.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        n.createNotificationChannel(ring);
        NotificationChannel loud = new NotificationChannel(LOUD, "Timers and alarms (backup)", NotificationManager.IMPORTANCE_HIGH);
        loud.setDescription("Used only if the phone doesn't let BenchSide ring by itself.");
        loud.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        loud.enableVibration(true);
        loud.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        n.createNotificationChannel(loud);
        NotificationChannel quiet = new NotificationChannel(QUIET, "Finished and snoozed", NotificationManager.IMPORTANCE_LOW);
        quiet.setDescription("Stays, without sound, after an alarm has rung or was snoozed.");
        n.createNotificationChannel(quiet);
    }

    private static Notification.Builder base(Context c, String key, JSONObject e, String channel) {
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(c, channel) : new Notification.Builder(c);
        int icon = c.getResources().getIdentifier("ic_stat_bench", "drawable", c.getPackageName());
        return b.setSmallIcon(icon == 0 ? c.getApplicationInfo().icon : icon)
            .setColor(0xFFA9660F)
            .setContentTitle(e.optString("title", "BenchSide"))
            .setShowWhen(true)
            .setWhen(e.optLong("at"))
            .setAutoCancel(true)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setContentIntent(open(c, key, e));
    }

    static Notification ringing(Context c, String key, JSONObject e, String channel) {
        Notification.Builder b = base(c, key, e, channel)
            .setContentText(e.optString("text"))
            .setStyle(new Notification.BigTextStyle().bigText(e.optString("big", e.optString("text"))))
            .setCategory(Notification.CATEGORY_ALARM)
            .setDeleteIntent(button(c, STOP, key));
        if (!e.optBoolean("cue")) {
            b.addAction(new Notification.Action.Builder(null, "Stop", button(c, STOP, key)).build());
            if (e.optLong("snoozeMs") > 0) b.addAction(new Notification.Action.Builder(null, e.optString("snoozeLabel", "Snooze"), button(c, SNOOZE, key)).build());
        }
        Notification n = b.build();
        if (LOUD.equals(channel)) n.flags |= Notification.FLAG_INSISTENT;
        return n;
    }

    /** What stays afterwards: the same words, no sound, and a line that says what happened. */
    static Notification quiet(Context c, String key, JSONObject e, String line) {
        channels(c);
        String big = e.optString("big", e.optString("text"));
        return base(c, key, e, QUIET).setContentText(line).setStyle(new Notification.BigTextStyle().bigText(line + (big.isEmpty() ? "" : "\n" + big))).build();
    }

    static String clock(Context c, long at) {
        Calendar d = Calendar.getInstance();
        d.setTimeInMillis(at);
        int h = d.get(Calendar.HOUR_OF_DAY), m = d.get(Calendar.MINUTE);
        String f = prefs(c).optString("clock", "auto");
        boolean h24 = "24".equals(f) || "auto".equals(f) && android.text.format.DateFormat.is24HourFormat(c);
        String mm = (m < 10 ? "0" : "") + m;
        return h24 ? (h < 10 ? "0" : "") + h + ":" + mm : (h % 12 == 0 ? 12 : h % 12) + ":" + mm + " " + (h < 12 ? "AM" : "PM");
    }

    /* ---- small things ---- */

    /** The same number the page gives a key (notifId in docs/index.html), so both name the same notification. */
    static int id(String key) {
        return (int) ((Math.abs((long) key.hashCode()) % 2147483646L) + 1);
    }

    static AlarmManager manager(Context c) {
        return (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    }

    static boolean exact(Context c) {
        AlarmManager am = manager(c);
        return am != null && (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms());
    }

    private static PendingIntent fire(Context c, String key) {
        return button(c, FIRE, key);
    }

    static PendingIntent button(Context c, String action, String key) {
        Intent i = new Intent(c, BenchAlarmReceiver.class).setAction(action).putExtra(KEY, key);
        return PendingIntent.getBroadcast(c, id(key), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent open(Context c, String key, JSONObject e) {
        Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (i == null) i = new Intent();
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra(ROUTE, e.optString("route", "home")).putExtra(KEY, key);
        return PendingIntent.getActivity(c, id(key), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
