package com.benchside.app;

import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * An image from the clipboard (docs/js/clip.js). has() looks only at the label Android keeps beside the clipboard, never at what is on it.
 * read() is called after a tap; from Android 12 the phone shows its own note then.
 */
@CapacitorPlugin(name = "BenchClip")
public class BenchClipPlugin extends Plugin {

    private static final int MAX = 40 * 1024 * 1024;

    private ClipboardManager clip() {
        return (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
    }

    private static boolean image(ClipDescription d) {
        return d != null && d.hasMimeType("image/*");
    }

    @PluginMethod
    public void has(PluginCall call) {
        boolean image = false;
        long at = 0;
        try {
            ClipDescription d = clip().getPrimaryClipDescription();
            image = image(d);
            if (image && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) at = d.getTimestamp();
        } catch (RuntimeException ignored) {
            // the app is not in front: nothing to say
        }
        call.resolve(new JSObject().put("image", image).put("id", String.valueOf(at)));
    }

    @PluginMethod
    public void read(PluginCall call) {
        ClipData data;
        try {
            data = clip().getPrimaryClip();
        } catch (RuntimeException e) {
            data = null;
        }
        Uri u = null;
        if (data != null && image(data.getDescription())) for (int i = 0; i < data.getItemCount() && u == null; i++) u = data.getItemAt(i).getUri();
        if (u == null) {
            call.reject("No image", "none");
            return;
        }
        final Uri from = u;
        new Thread(() -> {
            try (InputStream in = getContext().getContentResolver().openInputStream(from)) {
                if (in == null) throw new java.io.IOException("gone");
                String mime = getContext().getContentResolver().getType(from);
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[65536];
                for (int n; (n = in.read(buf)) > 0; ) {
                    out.write(buf, 0, n);
                    if (out.size() > MAX) {
                        call.reject("Too large", "big");
                        return;
                    }
                }
                call.resolve(new JSObject().put("mime", mime == null ? "image/png" : mime).put("data", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)));
            } catch (Exception | OutOfMemoryError e) {
                call.reject("The image could not be read", "none");
            }
        }).start();
    }
}
