package com.getcapacitor;

public class JSObject extends org.json.JSONObject { public JSObject put(String k, boolean v) { m.put(k, v); return this; } public JSObject put(String k, int v) { m.put(k, v); return this; } public JSObject put(String k, long v) { m.put(k, v); return this; } public JSObject put(String k, Object v) { m.put(k, v); return this; } public JSObject put(String k, String v) { m.put(k, v); return this; } }
