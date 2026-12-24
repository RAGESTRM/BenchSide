package android.app;

public class AlarmManager { public static final int RTC_WAKEUP = 0; public static final java.util.TreeMap<String, Object[]> SET = new java.util.TreeMap<>(); public static boolean exact = true;
    public static class AlarmClockInfo { final long at; public AlarmClockInfo(long at, PendingIntent p) { this.at = at; } } public boolean canScheduleExactAlarms() { return exact; }
    public void setAlarmClock(AlarmClockInfo a, PendingIntent p) { SET.put(p.id, new Object[] { a.at, p, true }); } public void setAndAllowWhileIdle(int t, long at, PendingIntent p) { SET.put(p.id, new Object[] { at, p, false }); } public void cancel(PendingIntent p) { SET.remove(p.id); } }
