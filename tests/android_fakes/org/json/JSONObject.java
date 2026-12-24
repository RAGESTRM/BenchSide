package org.json;

public class JSONObject {
    protected final java.util.LinkedHashMap<String, Object> m = new java.util.LinkedHashMap<>();
    public JSONObject() {}
    public JSONObject(String s) throws JSONException { P p = new P(s); JSONObject o = p.obj(); m.putAll(o.m); }
    public JSONObject put(String k, Object v) throws JSONException { if (v == null) m.remove(k); else m.put(k, v); return this; }
    public JSONObject put(String k, boolean v) throws JSONException { m.put(k, v); return this; }
    public JSONObject put(String k, int v) throws JSONException { m.put(k, v); return this; }
    public JSONObject put(String k, long v) throws JSONException { m.put(k, v); return this; }
    public Object remove(String k) { return m.remove(k); }
    public Object opt(String k) { return m.get(k); }
    public JSONObject optJSONObject(String k) { Object v = m.get(k); return v instanceof JSONObject ? (JSONObject) v : null; }
    public String optString(String k) { return optString(k, ""); }
    public String optString(String k, String d) { Object v = m.get(k); return v == null ? d : String.valueOf(v); }
    public boolean optBoolean(String k) { return optBoolean(k, false); }
    public boolean optBoolean(String k, boolean d) { Object v = m.get(k); return v instanceof Boolean ? (Boolean) v : d; }
    public long optLong(String k) { return optLong(k, 0); }
    public long optLong(String k, long d) { Object v = m.get(k); return v instanceof Number ? ((Number) v).longValue() : d; }
    public int optInt(String k, int d) { Object v = m.get(k); return v instanceof Number ? ((Number) v).intValue() : d; }
    public java.util.Iterator<String> keys() { return m.keySet().iterator(); }
    static String q(String s) { return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n") + "\""; }
    @Override public String toString() { StringBuilder b = new StringBuilder("{"); m.forEach((k, v) -> b.append(b.length() > 1 ? "," : "").append(q(k)).append(":").append(v instanceof String ? q((String) v) : String.valueOf(v))); return b.append("}").toString(); }
    static class P { final String s; int i = 0; P(String s) { this.s = s; }
        JSONObject obj() throws JSONException { JSONObject o = new JSONObject(); if (s.charAt(i++) != '{') throw new JSONException("{"); while (s.charAt(i) != '}') { if (s.charAt(i) == ',') i++; String k = str(); i++; o.m.put(k, val()); } i++; return o; }
        String str() { StringBuilder b = new StringBuilder(); i++; while (s.charAt(i) != '"') { char c = s.charAt(i++); if (c == '\\') { c = s.charAt(i++); b.append(c == 'n' ? '\n' : c); } else b.append(c); } i++; return b.toString(); }
        Object val() throws JSONException { char c = s.charAt(i); if (c == '{') return obj(); if (c == '"') return str(); int a = i; while (",}".indexOf(s.charAt(i)) < 0) i++; String t = s.substring(a, i); return t.equals("true") ? (Object) true : t.equals("false") ? (Object) false : (Object) Long.valueOf(t); } }
}
