package com.benchside.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Wakes up when an alarm is due, when Stop or Snooze is tapped, and after the phone restarts or the app is updated. */
public class BenchAlarmReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent == null ? null : intent.getAction();
        if (action == null) return;
        String key = intent.getStringExtra(BenchAlarms.KEY);
        Context c = context.getApplicationContext();
        switch (action) {
            case BenchAlarms.FIRE:
                if (key != null) BenchAlarms.fired(c, key);
                break;
            case BenchAlarms.STOP:
                BenchAlarms.stop(c, key);
                break;
            case BenchAlarms.SNOOZE:
                if (key != null) BenchAlarms.snooze(c, key);
                break;
            case Intent.ACTION_BOOT_COMPLETED:
            case Intent.ACTION_MY_PACKAGE_REPLACED:
                BenchAlarms.restore(c);
                break;
            default:
                break;
        }
    }
}
