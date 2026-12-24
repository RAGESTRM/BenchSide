package android.app;

public class PendingIntent { public static final int FLAG_UPDATE_CURRENT = 1, FLAG_IMMUTABLE = 2; public final android.content.Intent i; public final String id; PendingIntent(android.content.Intent i, int r) { this.i = i; id = i.getAction() + "/" + r; }
    public static PendingIntent getBroadcast(android.content.Context c, int r, android.content.Intent i, int f) { return new PendingIntent(i, r); } public static PendingIntent getActivity(android.content.Context c, int r, android.content.Intent i, int f) { return new PendingIntent(i, r); }
    public void send(android.content.Context c) { new com.benchside.app.BenchAlarmReceiver().onReceive(c, i); } }
