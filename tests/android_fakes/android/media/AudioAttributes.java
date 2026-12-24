package android.media;

public class AudioAttributes { public static final int USAGE_ALARM = 4, CONTENT_TYPE_SONIFICATION = 4; public int usage; public static class Builder { final AudioAttributes a = new AudioAttributes(); public Builder setUsage(int u) { a.usage = u; return this; } public Builder setContentType(int t) { return this; } public AudioAttributes build() { return a; } } }
