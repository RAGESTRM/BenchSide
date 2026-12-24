package com.benchside.app;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Iterator;
import org.json.JSONException;
import org.json.JSONObject;

/** The page's side of BenchSide's alarms (docs/index.html: Phone, scheduleNotif, cancelNotif). */
@CapacitorPlugin(name = "BenchAlarm")
public class BenchAlarmPlugin extends Plugin {

    private static BenchAlarmPlugin live;

    @Override
    public void load() {
        live = this;
        BenchAlarms.channels(getContext());
        opened(getActivity().getIntent());
    }

    @Override
    protected void handleOnDestroy() {
        if (live == this) live = null;
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        opened(intent);
    }

    /** A tapped notification: silence, then the screen it is about. */
    private void opened(Intent i) {
        if (i == null || !i.hasExtra(BenchAlarms.ROUTE)) return;
        String route = i.getStringExtra(BenchAlarms.ROUTE), key = i.getStringExtra(BenchAlarms.KEY);
        i.removeExtra(BenchAlarms.ROUTE);
        if (key != null && BenchRingService.isRinging(key)) BenchAlarms.stop(getContext(), key);
        notifyListeners("open", new JSObject().put("route", route), true);
    }

    static void tell(String what, String key, long at) {
        BenchAlarmPlugin p = live;
        if (p != null) p.notifyListeners(what, new JSObject().put("key", key).put("at", at));
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        String key = call.getString("key");
        long at = call.getData().optLong("at", 0); // optLong takes whole numbers of any size; PluginCall.getLong only the big ones
        if (key == null || at <= 0) {
            call.reject("An alarm needs a key and a time");
            return;
        }
        try {
            JSONObject e = new JSONObject();
            for (String k : new String[] { "title", "text", "big", "route", "snoozeLabel" }) e.put(k, call.getString(k, ""));
            e.put("at", at).put("cue", Boolean.TRUE.equals(call.getBoolean("cue", false))).put("alarm", Boolean.TRUE.equals(call.getBoolean("alarm", false))).put("snoozeMs", call.getData().optLong("snoozeMs", 0));
            JSONObject was = BenchAlarms.get(getContext(), key);
            if (was != null && was.optBoolean("snoozed") && was.optLong("at") == at) e.put("snoozed", true);
            else BenchAlarms.notes(getContext()).cancel(BenchAlarms.id(key)); // an old "Rang at" line for the same timer
            BenchAlarms.put(getContext(), key, e);
            call.resolve();
        } catch (JSONException x) {
            call.reject("The alarm could not be saved");
        }
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        String key = call.getString("key");
        if (key != null) BenchAlarms.cancel(getContext(), key);
        call.resolve();
    }

    /** Stop the ring. Without a key: whatever is ringing. */
    @PluginMethod
    public void stop(PluginCall call) {
        BenchAlarms.stopFromApp(getContext(), call.getString("key"));
        call.resolve();
    }

    @PluginMethod
    public void list(PluginCall call) {
        JSArray items = new JSArray();
        JSONObject all = BenchAlarms.all(getContext());
        for (Iterator<String> i = all.keys(); i.hasNext(); ) {
            String k = i.next();
            JSONObject e = all.optJSONObject(k);
            if (e != null && !e.optBoolean("rang")) items.put(new JSObject().put("key", k).put("at", e.optLong("at")).put("snoozed", e.optBoolean("snoozed")));
        }
        call.resolve(new JSObject().put("items", items));
    }

    @PluginMethod
    public void prefs(PluginCall call) {
        try {
            JSONObject p = new JSONObject();
            p.put("sound", call.getString("sound", "beeps")).put("vibrate", !Boolean.FALSE.equals(call.getBoolean("vibrate", true)));
            p.put("seconds", call.getData().optInt("seconds", 45)).put("onSilent", !Boolean.FALSE.equals(call.getBoolean("onSilent", true))).put("clock", call.getString("clock", "auto"));
            for (String k : new String[] { "tone", "alarmSound", "alarmTone" }) p.put(k, call.getString(k, ""));
            BenchAlarms.savePrefs(getContext(), p);
        } catch (JSONException ignored) {
            // the defaults stay
        }
        call.resolve();
    }

    /** What the phone allows, and its 24-hour switch. */
    @PluginMethod
    public void can(PluginCall call) {
        Context c = getContext();
        NotificationManager n = BenchAlarms.notes(c);
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        android.app.ActivityManager am = (android.app.ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE);
        boolean free = pm == null || pm.isIgnoringBatteryOptimizations(c.getPackageName());
        boolean limited = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && am != null && am.isBackgroundRestricted();
        call.resolve(
            new JSObject()
                .put("notifications", Build.VERSION.SDK_INT < Build.VERSION_CODES.N || n.areNotificationsEnabled())
                .put("exact", BenchAlarms.exact(c))
                .put("battery", free || !limited)
                .put("is24", android.text.format.DateFormat.is24HourFormat(c))
        );
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Context c = getContext();
        Uri me = Uri.parse("package:" + c.getPackageName());
        String what = call.getString("what", "");
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me);
        if ("notifications".equals(what) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName());
        else if ("exact".equals(what) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, me);
        try {
            c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (RuntimeException e) {
            c.startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        }
        call.resolve();
    }
}
