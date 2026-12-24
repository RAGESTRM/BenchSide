package com.benchside.app;

import android.app.*; import android.content.*; import android.media.*; import android.os.*; import com.getcapacitor.*;
/** Runs BenchSide's alarm code against small stand-ins for Android. Prints one line per check; the last line is the count that failed. */
public class AlarmTest {
    static int bad = 0; static final Context C = new Context(); static final BenchAlarmPlugin P = new BenchAlarmPlugin();
    static void ok(String what, boolean b) { System.out.println((b ? "ok   " : "FAIL ") + what); if (!b) bad++; }
    static void set(String key, long in, boolean cue, long snooze) { PluginCall c = new PluginCall(); c.d.put("key", key); c.d.put("title", key + " title"); c.d.put("text", "t"); c.d.put("big", "b"); c.d.put("route", "timer"); c.d.put("at", System.currentTimeMillis() + in); c.d.put("cue", cue); c.d.put("snoozeMs", (int) snooze); c.d.put("snoozeLabel", "Snooze 5 min"); P.schedule(c); if (c.err != null) ok(c.err, false); }
    static Object[] alarm(String key) { return AlarmManager.SET.get(BenchAlarms.FIRE + "/" + BenchAlarms.id(key)); }
    static Notification note(String key) { return NotificationManager.SHOWN.get(BenchAlarms.id(key)); }
    static void fire(String key) { Object[] a = alarm(key); AlarmManager.SET.remove(BenchAlarms.FIRE + "/" + BenchAlarms.id(key)); ((PendingIntent) a[1]).send(C); }
    static void timeUp() { for (Object[] q : new java.util.ArrayList<>(Handler.Q)) { Handler.Q.remove(q); ((Runnable) q[1]).run(); } }
    static void clean() { P.stop(new PluginCall()); for (String k : new String[] { "a", "b", "c", "cue" }) BenchAlarms.cancel(C, k); NotificationManager.SHOWN.clear(); }
    public static void main(String[] x) {
        P.load();
        set("a", 0, false, 300000); ok("set as an exact alarm clock", alarm("a") != null && (Boolean) alarm("a")[2]);
        fire("a"); ok("rings, looping, at alarm volume", AudioTrack.playing == 1 && AudioTrack.looping && AudioTrack.usage == AudioAttributes.USAGE_ALARM); ok("vibrates", Vibrator.on > 0);
        ok("notification with Stop and Snooze", note("a") != null && note("a").buttons.keySet().toString().equals("[Stop, Snooze 5 min]"));
        note("a").buttons.get("Stop").send(C); ok("Stop: silent and gone", AudioTrack.playing == 0 && note("a") == null && Vibrator.on == 0); ok("the page hears about it", Plugin.TOLD.toString().contains("stopped"));
        set("a", 0, false, 300000); fire("a"); note("a").buttons.get("Snooze 5 min").send(C); long left = (Long) alarm("a")[0] - System.currentTimeMillis();
        ok("Snooze: silent, set again in 5 minutes", AudioTrack.playing == 0 && Math.abs(left - 300000) < 2000); ok("Snooze: the notification says when", note("a").text.startsWith("Rings again at")); ok("Snooze: the page gets the new time", Plugin.TOLD.get(Plugin.TOLD.size() - 1).startsWith("snoozed"));
        PluginCall l = new PluginCall(); P.list(l); ok("listed as snoozed", ((JSArray) l.out.opt("items")).l.toString().contains("\"snoozed\":true"));
        PluginCall can = new PluginCall(); can.d.put("key", "a"); P.cancel(can); ok("removed in the app: alarm and notification gone", alarm("a") == null && note("a") == null);
        set("a", 0, false, 300000); fire("a"); timeUp(); ok("nobody stops it: silent, and stays with the time it rang", AudioTrack.playing == 0 && note("a") != null && note("a").text.startsWith("Rang at") && note("a").buttons.isEmpty()); clean();
        set("a", 0, false, 300000); set("b", 0, false, 60000); fire("a"); fire("b"); ok("two at once: one ring, two notifications", AudioTrack.playing == 1 && note("a") != null && note("b") != null);
        note("a").buttons.get("Stop").send(C); ok("stopping one keeps the other's notification", AudioTrack.playing == 0 && note("a") == null); clean();
        set("a", 0, false, 300000); fire("a"); P.stop(new PluginCall()); ok("Stop in the app", AudioTrack.playing == 0 && note("a") == null); clean();
        set("a", 0, false, 300000); fire("a"); set("cue", 0, true, 0); fire("cue"); ok("a cue doesn't cut a ring short", AudioTrack.playing == 1 && AudioTrack.looping && note("a") != null); clean();
        set("cue", 0, true, 0); fire("cue"); ok("a cue alone: once, no buttons", AudioTrack.playing == 1 && !AudioTrack.looping && note("cue").buttons.isEmpty()); timeUp(); ok("a cue leaves nothing behind", AudioTrack.playing == 0 && note("cue") == null); clean();
        set("a", 600000, false, 0); AlarmManager.SET.clear(); new BenchAlarmReceiver().onReceive(C, new Intent(Intent.ACTION_BOOT_COMPLETED)); ok("restart: set again", alarm("a") != null); clean();
        set("a", -3600000, false, 0); AlarmManager.SET.clear(); new BenchAlarmReceiver().onReceive(C, new Intent(Intent.ACTION_BOOT_COMPLETED)); ok("missed while off: said, not rung", alarm("a") == null && AudioTrack.playing == 0 && note("a").text.startsWith("Missed")); clean();
        PluginCall pr = new PluginCall(); pr.d.put("onSilent", false); pr.d.put("sound", "chime"); P.prefs(pr); AudioManager.mode = 1; set("a", 0, false, 0); fire("a"); ok("'Ring on silent' off, phone on vibrate: only vibrates", AudioTrack.playing == 0 && Vibrator.on > 0); clean(); AudioManager.mode = 0; set("a", 0, false, 0); fire("a"); ok("… and on silent: neither", AudioTrack.playing == 0 && Vibrator.on == 0 && note("a") != null); clean(); AudioManager.mode = 2;
        P.prefs(new PluginCall()); Service.refuseKind = 1024; set("a", 0, false, 0); fire("a"); ok("one kind of service refused: the other rings", AudioTrack.playing == 1); clean(); Service.refuseKind = 0;
        Context.refuse = true; set("a", 0, false, 0); fire("a"); ok("service refused: a notification that rings by itself", note("a") != null && (note("a").flags & Notification.FLAG_INSISTENT) != 0 && "benchside-ring-loud".equals(note("a").channel)); clean(); Context.refuse = false;
        PluginCall tn = new PluginCall(); tn.d.put("sound", "beeps"); tn.d.put("alarmSound", "tone"); tn.d.put("alarmTone", "content://tones/7"); P.prefs(tn);
        set("a", 0, false, 0); fire("a"); ok("a timer keeps its own sound", AudioTrack.playing == 1 && MediaPlayer.playing == null); clean();
        PluginCall al = new PluginCall(); al.d.put("key", "a"); al.d.put("title", "Alarm"); al.d.put("text", "t"); al.d.put("big", "b"); al.d.put("at", System.currentTimeMillis()); al.d.put("alarm", true);
        P.schedule(al); fire("a"); ok("an alarm rings with the phone's tone", AudioTrack.playing == 0 && "content://tones/7".equals(MediaPlayer.playing)); note("a").buttons.get("Stop").send(C); ok("Stop ends the tone", MediaPlayer.playing == null); clean();
        MediaPlayer.broken = true; al.out = null; P.schedule(al); fire("a"); ok("a tone that has gone: the beeps", AudioTrack.playing == 1 && MediaPlayer.playing == null); clean(); MediaPlayer.broken = false; P.prefs(new PluginCall());
        AlarmManager.exact = false; set("a", 1000, false, 0); ok("no exact alarms allowed: still set", alarm("a") != null && !(Boolean) alarm("a")[2]); clean(); AlarmManager.exact = true;
        for (int i = 0; i < 90; i++) set("many" + i, 60000L * (i + 1), false, 0); ok("90 waiting: the nearest 60 are handed over", AlarmManager.SET.size() == 60 && alarm("many0") != null && alarm("many89") == null); for (int i = 0; i < 40; i++) BenchAlarms.cancel(C, "many" + i); BenchAlarms.arm(C); ok("… and the rest follow", alarm("many89") != null); for (int i = 0; i < 90; i++) BenchAlarms.cancel(C, "many" + i);
        set("a", 0, false, 0); set("a", 600000, false, 0); ok("moving one replaces it", AlarmManager.SET.size() == 1 && (Long) alarm("a")[0] > System.currentTimeMillis() + 500000); clean();
        for (String s : new String[] { "beeps", "chime", "pulse", "soft", "melody", "cheer", "rise", "siren" }) { short[] w = BenchRingService.wave(s); int top = 0; for (short v : w) top = Math.max(top, Math.abs(v)); ok("sound " + s + ": loud, not clipped", top > 15000 && top <= 32767); }
        System.out.println("ids " + BenchAlarms.id("tim-t1abc") + " " + BenchAlarms.id("alm-zzzzzzzz") + " " + BenchAlarms.id("pro-i9#12")); System.out.println(bad);
    }
}
