package android.webkit;

public class WebView {
    public String answer = "null", asked;

    public WebSettings getSettings() {
        return new WebSettings();
    }

    public void evaluateJavascript(String script, ValueCallback<String> done) {
        asked = script;
        done.onReceiveValue(answer);
    }
}
