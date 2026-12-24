package android.app;

public class NotificationManager { public static final int IMPORTANCE_HIGH = 4, IMPORTANCE_LOW = 2; public static final java.util.Map<Integer, Notification> SHOWN = new java.util.LinkedHashMap<>(); public void createNotificationChannel(NotificationChannel c) {} public void notify(int id, Notification n) { SHOWN.put(id, n); } public void cancel(int id) { Notification n = SHOWN.get(id); if (n != null && !n.fg) SHOWN.remove(id); else if (n != null) SHOWN.remove(id); } public boolean areNotificationsEnabled() { return true; } }
