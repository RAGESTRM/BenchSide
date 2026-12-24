package com.getcapacitor;

public class PluginCall { public final JSObject d = new JSObject(); public JSObject out; public String err; public JSObject getData() { return d; } public String getString(String k) { return getString(k, null); } public String getString(String k, String v) { Object o = d.opt(k); return o instanceof String ? (String) o : v; } public Boolean getBoolean(String k, Boolean v) { Object o = d.opt(k); return o instanceof Boolean ? (Boolean) o : v; } public void resolve() {} public void resolve(JSObject o) { out = o; } public void reject(String m) { err = m; } }
