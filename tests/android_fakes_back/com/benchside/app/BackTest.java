package com.benchside.app;

public class BackTest {
    public static void main(String[] a) {
        BenchActivity it = new BenchActivity();
        it.onCreate(null);
        for (String answer : new String[] { "true", "false", "null" }) {
            it.getBridge().view.answer = answer;
            it.getOnBackPressedDispatcher().onBackPressed();
            System.out.println(answer + " " + it.putAway);
        }
        System.out.println(it.getBridge().view.asked);
    }
}
