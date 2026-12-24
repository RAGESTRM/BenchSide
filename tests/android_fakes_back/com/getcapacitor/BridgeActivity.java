package com.getcapacitor;

import android.os.Bundle;
import androidx.activity.OnBackPressedDispatcher;

public class BridgeActivity {
    private final Bridge bridge = new Bridge();
    private final OnBackPressedDispatcher back = new OnBackPressedDispatcher();
    public int putAway;

    public void onCreate(Bundle b) {}

    public void registerPlugin(Class<?> c) {}

    public Bridge getBridge() {
        return bridge;
    }

    public OnBackPressedDispatcher getOnBackPressedDispatcher() {
        return back;
    }

    public boolean moveTaskToBack(boolean nonRoot) {
        putAway++;
        return true;
    }
}
