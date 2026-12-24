package android.content;

public class Intent { public static final int FLAG_ACTIVITY_NEW_TASK = 1, FLAG_ACTIVITY_SINGLE_TOP = 2; public static final String ACTION_BOOT_COMPLETED = "android.intent.action.BOOT_COMPLETED", ACTION_MY_PACKAGE_REPLACED = "android.intent.action.MY_PACKAGE_REPLACED";
    String action; public Class<?> to; final java.util.Map<String, String> x = new java.util.HashMap<>(); public Intent() {} public Intent(String a) { action = a; } public Intent(String a, android.net.Uri u) { action = a; } public Intent(Context c, Class<?> k) { to = k; }
    public Intent setAction(String a) { action = a; return this; } public String getAction() { return action; } public Intent putExtra(String k, String v) { x.put(k, v); return this; } public String getStringExtra(String k) { return x.get(k); } public boolean hasExtra(String k) { return x.containsKey(k); } public void removeExtra(String k) { x.remove(k); } public Intent addFlags(int f) { return this; } }
