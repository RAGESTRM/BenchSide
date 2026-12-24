package androidx.activity;

public class OnBackPressedDispatcher {
    private OnBackPressedCallback last;

    public void addCallback(Object owner, OnBackPressedCallback c) {
        last = c;
    }

    public void onBackPressed() {
        last.handleOnBackPressed();
    }
}
