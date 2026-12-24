package android.media;

public class AudioManager { public static final int RINGER_MODE_NORMAL = 2, RINGER_MODE_VIBRATE = 1, AUDIOFOCUS_GAIN_TRANSIENT = 2, AUDIO_SESSION_ID_GENERATE = 0; public static int mode = 2; public int getRingerMode() { return mode; } public int requestAudioFocus(AudioFocusRequest r) { return 1; } public int abandonAudioFocusRequest(AudioFocusRequest r) { return 1; } }
