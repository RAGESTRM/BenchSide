package android.os;

public class Handler { public static final java.util.List<Object[]> Q = new java.util.ArrayList<>(); public Handler(Looper l) {}
    public boolean postDelayed(Runnable r, long ms) { Q.add(new Object[] { this, r, ms }); return true; }
    public void removeCallbacksAndMessages(Object o) { Q.removeIf(x -> x[0] == this); } }
