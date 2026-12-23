package com.benchside.app;

import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The launcher icon follows the colour picked in Settings. Android has no "set icon" call: each colour is an
 * activity-alias of its own (scripts/android/patch_android.py writes them) and exactly one is switched on.
 * The change is kept until the app goes to the background, because some launchers close an app whose icon changes.
 */
@CapacitorPlugin(name = "BenchIcon")
public class BenchIconPlugin extends Plugin {

    /** Filled in by patch_android.py from docs/js/theme.js. The first one is the icon the app is installed with. */
    private static final String[] IDS = { /*IDS*/ };

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences("bench_icon", Context.MODE_PRIVATE);
    }

    private ComponentName alias(String id) {
        String pkg = BenchIconPlugin.class.getPackage().getName();
        return new ComponentName(getContext(), pkg + (id.equals(IDS[0]) ? ".MainActivity" : ".Icon_" + id));
    }

    @PluginMethod
    public void set(PluginCall call) {
        String id = call.getString("id", IDS[0]);
        for (String known : IDS) {
            if (known.equals(id)) {
                prefs().edit().putString("wanted", id).apply();
                call.resolve();
                return;
            }
        }
        call.reject("Unknown icon");
    }

    @Override
    protected void handleOnStop() {
        super.handleOnStop();
        String wanted = prefs().getString("wanted", IDS[0]);
        PackageManager pm = getContext().getPackageManager();
        int now = pm.getComponentEnabledSetting(alias(wanted));
        if (now == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) return;
        if (now == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && wanted.equals(IDS[0])) return;
        try {
            // the new one first, so there is never a moment without an icon
            pm.setComponentEnabledSetting(alias(wanted), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (String id : IDS) {
                if (!id.equals(wanted)) {
                    pm.setComponentEnabledSetting(alias(id), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
                }
            }
        } catch (RuntimeException e) {
            // keep the icon that is there
        }
    }
}
