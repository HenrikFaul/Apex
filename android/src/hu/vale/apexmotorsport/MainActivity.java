package hu.vale.apexmotorsport;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;

import java.io.IOException;
import java.io.InputStream;

/**
 * APEX Motorsport — natív Android shell.
 *
 * Őszinte architektúra: ez NEM Unity/Unreal natív motor. Egy natív Android
 * Activity, amely teljes képernyős, hardveresen gyorsított WebView-ban futtatja
 * a böngészős WebGL (Three.js) játékot az APK assets/game/ mappájából,
 * teljesen offline. A natív réteg adja: immersive mód, landscape, ébren
 * tartott képernyő, lifecycle-kezelés, vissza gomb, látható hibajelzés.
 */
public class MainActivity extends Activity {

    private static final String GAME_URL = "file:///android_asset/game/index.html";
    private static final String GAME_ASSET = "game/index.html";

    private WebView webView;
    private TextView errorView;
    private boolean pageLoaded = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Képernyő ébren tartása verseny közben.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // Notch / kivágás területének használata fekvő módban.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.BLACK);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));

        errorView = new TextView(this);
        errorView.setTextColor(Color.WHITE);
        errorView.setBackgroundColor(Color.rgb(24, 8, 8));
        errorView.setGravity(Gravity.CENTER);
        errorView.setPadding(64, 64, 64, 64);
        errorView.setTextSize(17f);
        errorView.setVisibility(View.GONE);
        root.addView(errorView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));

        setContentView(root);
        applyImmersiveMode();

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // motorhang autoplay
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        // A játék ES-modulokat tölt be file:// alól (lib/three.module.min.js),
        // ehhez kell a file-URL-eredetű hozzáférés. Csak saját, APK-ba csomagolt
        // tartalom fut, hálózati engedély nincs a manifestben.
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            s.setSafeBrowsingEnabled(false);
        }

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage msg) {
                // A játék konzolhibái logcatbe kerülnek, nem némán eltűnnek.
                android.util.Log.d("APEX-WebView",
                        msg.messageLevel() + ": " + msg.message()
                                + " (" + msg.sourceId() + ":" + msg.lineNumber() + ")");
                return true;
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                pageLoaded = true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request,
                                        WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    showError("Hiba a játék betöltésekor.\n\n"
                            + error.getDescription()
                            + "\n\nPróbáld újraindítani az alkalmazást. "
                            + "Ha a hiba marad, telepítsd újra az APK-t.");
                }
            }
        });

        if (!assetExists(GAME_ASSET)) {
            showError("Hiányzik a játék az APK-ból:\nassets/" + GAME_ASSET
                    + "\n\nEz build-hiba: építsd újra az APK-t a build_apk.sh "
                    + "szkripttel, miután a játék elkészült a "
                    + "workspace/your_files/apex-motorsport/ mappában.");
            return;
        }

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(GAME_URL);
        }
    }

    private boolean assetExists(String path) {
        try (InputStream in = getAssets().open(path)) {
            return in.available() > 0;
        } catch (IOException e) {
            return false;
        }
    }

    private void showError(String message) {
        errorView.setText("APEX MOTORSPORT\n\n" + message);
        errorView.setVisibility(View.VISIBLE);
        webView.setVisibility(View.GONE);
    }

    private void applyImmersiveMode() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveMode();
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
            webView.pauseTimers();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            webView.resumeTimers();
        }
        applyImmersiveMode();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            if (webView != null && pageLoaded && webView.canGoBack()) {
                webView.goBack();
                return true;
            }
            // Nincs hova visszalépni a játékban: kilépés a megszokott módon.
            finish();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
