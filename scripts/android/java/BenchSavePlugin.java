package com.benchside.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.provider.DocumentsContract;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * "Save to this phone" (docs/index.html: saveFile). Android's own save window asks where the file goes, so BenchSide needs no
 * storage permission and sees nothing else on the phone. The page has already written the file to the app's cache; only that is copied.
 */
@CapacitorPlugin(name = "BenchSave")
public class BenchSavePlugin extends Plugin {

    /** The cached file the page named, or null when it is missing or lies anywhere outside the cache. */
    private File cached(PluginCall call) {
        try {
            File dir = getContext().getCacheDir().getCanonicalFile();
            File f = new File(dir, call.getString("name", "")).getCanonicalFile();
            return f.isFile() && dir.equals(f.getParentFile()) ? f : null;
        } catch (IOException e) {
            return null;
        }
    }

    @PluginMethod
    public void save(PluginCall call) {
        File f = cached(call);
        if (f == null) {
            call.reject("The file was not ready", "missing");
            return;
        }
        Intent ask = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        ask.addCategory(Intent.CATEGORY_OPENABLE);
        ask.setType(call.getString("mime", "application/octet-stream"));
        ask.putExtra(Intent.EXTRA_TITLE, f.getName());
        try {
            startActivityForResult(call, ask, "picked");
        } catch (ActivityNotFoundException e) {
            call.reject("This phone has no save window", "nopicker");
        }
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri to = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || to == null) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        File f = cached(call);
        new Thread(() -> { // a backup with photos can be large, and the place picked can be a cloud drive
            try {
                if (f == null) throw new IOException("the file was gone");
                try (InputStream in = new FileInputStream(f); OutputStream out = getContext().getContentResolver().openOutputStream(to, "w")) {
                    if (out == null) throw new IOException("that place can't be written to");
                    byte[] buf = new byte[65536];
                    for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                }
                f.delete();
                call.resolve(new JSObject().put("saved", true));
            } catch (Exception e) {
                try { // never leave half a backup that looks whole
                    DocumentsContract.deleteDocument(getContext().getContentResolver(), to);
                } catch (Exception ignored) {
                    // that place doesn't allow it
                }
                call.reject(String.valueOf(e.getMessage()), "failed");
            }
        }).start();
    }
}
