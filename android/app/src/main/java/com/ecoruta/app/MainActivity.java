package com.ecoruta.app;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (getBridge() == null) return;
        WebView web = getBridge().getWebView();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                web.evaluateJavascript("""
                    (() => {
                      const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
                      if (dialog) {
                        if (dialog.requestClose) dialog.requestClose();
                        else dialog.close();
                        return true;
                      }
                      if (history.state?.idx > 0) {
                        history.back();
                        return true;
                      }
                      if (location.hash && location.hash !== '#/') {
                        location.replace('#/');
                        return true;
                      }
                      return false;
                    })()
                    """, handled -> {
                    if ("true".equals(handled)) return;
                    if (web.canGoBack()) {
                        web.goBack();
                        return;
                    }
                    setEnabled(false);
                    try {
                        getOnBackPressedDispatcher().onBackPressed();
                    } finally {
                        setEnabled(true);
                    }
                });
            }
        });
    }
}
