package com.getcapacitor;

public class Plugin { public static final java.util.List<String> TOLD = new java.util.ArrayList<>(); public android.content.Context getContext() { return new android.content.Context(); } public android.app.Activity getActivity() { return new android.app.Activity(); } public void load() {} protected void handleOnDestroy() {} protected void handleOnNewIntent(android.content.Intent i) {} protected void notifyListeners(String e, JSObject o) { TOLD.add(e + " " + o); } protected void notifyListeners(String e, JSObject o, boolean keep) { TOLD.add(e + " " + o); } }
