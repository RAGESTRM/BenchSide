package android.app;

public abstract class Service extends android.content.Context { public static final int START_NOT_STICKY = 2, STOP_FOREGROUND_DETACH = 2; public static int refuseKind = 0; int front = 0;
    public abstract android.os.IBinder onBind(android.content.Intent i); public int onStartCommand(android.content.Intent i, int f, int s) { return 0; } public void onDestroy() {} public void stopSelf() { stopService(null); }
    public void startForeground(int id, Notification n, int kind) { if (kind == refuseKind) throw new SecurityException("kind"); startForeground(id, n); } public void startForeground(int id, Notification n) { if (front != 0 && front != id) NotificationManager.SHOWN.remove(front); front = id; n.fg = true; NotificationManager.SHOWN.put(id, n); }
    public void stopForeground(int how) { front = 0; } public void stopForeground(boolean r) { front = 0; } public void gone() { if (front != 0) { NotificationManager.SHOWN.remove(front); front = 0; } } }
