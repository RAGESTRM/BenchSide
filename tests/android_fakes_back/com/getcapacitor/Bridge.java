package com.getcapacitor;

import android.webkit.WebView;

public class Bridge {
    public final WebView view = new WebView();

    public WebView getWebView() {
        return view;
    }
}
