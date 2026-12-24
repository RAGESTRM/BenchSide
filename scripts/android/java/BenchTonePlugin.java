package com.benchside.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

/** "A sound from my phone" (docs/index.html: Settings, Alarms and notifications). Android's own list of alarm tones; BenchSide only keeps which one was picked. */
@CapacitorPlugin(name = "BenchTone")
public class BenchTonePlugin extends Plugin {

    private Ringtone heard;

    @PluginMethod
    @SuppressWarnings("deprecation")
    public void pick(PluginCall call) {
        String now = call.getString("uri", "");
        Intent ask = new Intent(RingtoneManager.ACTION_RINGTONE_PICKER);
        ask.putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_ALARM);
        ask.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false);
        ask.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true);
        ask.putExtra(RingtoneManager.EXTRA_RINGTONE_EXISTING_URI, now.isEmpty() ? RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) : Uri.parse(now));
        try {
            startActivityForResult(call, ask, "picked");
        } catch (ActivityNotFoundException e) {
            call.reject("This phone has no list of tones", "nopicker");
        }
    }

    @ActivityCallback
    @SuppressWarnings("deprecation")
    private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri u = result.getResultCode() != Activity.RESULT_OK || result.getData() == null ? null : result.getData().getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI);
        JSObject out = new JSObject();
        if (u != null) {
            Ringtone r = RingtoneManager.getRingtone(getContext(), u);
            out.put("uri", u.toString()).put("name", r == null ? "Phone tone" : r.getTitle(getContext()));
        }
        call.resolve(out);
    }

    /** Lets it be heard for a few seconds. */
    @PluginMethod
    public void play(PluginCall call) {
        hush();
        String s = call.getString("uri", "");
        heard = s.isEmpty() ? null : RingtoneManager.getRingtone(getContext(), Uri.parse(s));
        if (heard == null) {
            call.reject("That tone is gone", "gone");
            return;
        }
        heard.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
        heard.play();
        Ringtone mine = heard;
        new Handler(Looper.getMainLooper()).postDelayed(() -> { if (heard == mine) hush(); }, 5000);
        call.resolve();
    }

    private void hush() {
        if (heard != null) heard.stop();
        heard = null;
    }

    @Override
    protected void handleOnPause() {
        hush();
    }
}
