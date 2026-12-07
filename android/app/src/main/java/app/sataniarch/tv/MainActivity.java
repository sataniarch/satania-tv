package app.sataniarch.tv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.drawable.Animatable;
import android.graphics.drawable.Drawable;
import android.os.Handler;
import android.os.Looper;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.webkit.WebViewAssetLoader;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/assets/www/index.html";
    private static final int MIN_CHROME = 60;

    private static final long SPLASH_MAX_MS = 15000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private View splash;
    private WebView web;
    private boolean ready;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().getDecorView().setBackgroundColor(Color.BLACK);
        hideSystemUi();

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        setContentView(root);
        splash = buildSplash();
        root.addView(splash, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        root.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                root.getViewTreeObserver().removeOnPreDrawListener(this);
                root.post(new Runnable() { public void run() { startWeb(); } });
                return true;
            }
        });
    }

    private void startWeb() {
        int chrome = chromeMajor();
        if (chrome > 0 && chrome < MIN_CHROME) {
            showMessage("This TV has an old \"Android System WebView\" (Chrome " + chrome + ").\n\nUpdate it in Google Play, then open Satania Archive again.");
            return;
        }
        try {
            web = new WebView(this);
        } catch (Throwable t) {
            showMessage("This device has no Android System WebView.\n\nInstall or enable it, then open Satania Archive again.");
            return;
        }
        root.addView(web, 0, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        configure(web);
        web.loadUrl(HOME);
        handler.postDelayed(hideSplash, SPLASH_MAX_MS);
    }

    private View buildSplash() {
        android.content.res.Resources r = getResources();
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(Color.BLACK);

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.splash_logo);
        logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        box.addView(logo, new LinearLayout.LayoutParams(r.getDimensionPixelSize(R.dimen.splash_logo_w), r.getDimensionPixelSize(R.dimen.splash_logo_h)));

        ImageView spinner = new ImageView(this);
        spinner.setImageResource(R.drawable.splash_spinner);
        int s = r.getDimensionPixelSize(R.dimen.splash_spinner);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(s, s);
        lp.topMargin = r.getDimensionPixelSize(R.dimen.splash_gap);
        box.addView(spinner, lp);
        Drawable d = spinner.getDrawable();
        if (d instanceof Animatable) ((Animatable) d).start();
        return box;
    }

    private final Runnable hideSplash = new Runnable() {
        @Override
        public void run() {
            if (splash == null) return;
            final View s = splash;
            splash = null;
            handler.removeCallbacks(this);
            s.animate().alpha(0f).setDuration(250).withEndAction(new Runnable() {
                public void run() { if (root != null) root.removeView(s); }
            }).start();
        }
    };

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void configure(WebView w) {
        w.setBackgroundColor(Color.BLACK);
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        w.setVerticalScrollBarEnabled(false);
        w.setHorizontalScrollBarEnabled(false);

        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        w.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !HOST.equals(r.getUrl().getHost());
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                ready = true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                runOnUiThread(new Runnable() { public void run() { recreate(); } });
                return true;
            }
        });

        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public Bitmap getDefaultVideoPoster() {
                return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888);
            }
        });

        w.addJavascriptInterface(new Bridge(), "TVNative");
        w.setFocusable(true);
        w.requestFocus();
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        String a = KeyMap.action(e.getKeyCode());
        if (web == null || a == null) return super.dispatchKeyEvent(e);
        if (!ready) {
            if ("back".equals(a) && e.getAction() == KeyEvent.ACTION_UP) finish();
            return true;
        }
        if (e.getAction() == KeyEvent.ACTION_DOWN) js("down", a, e);
        else if (e.getAction() == KeyEvent.ACTION_UP) js("up", a, e);
        return true;
    }

    @Override
    public void onBackPressed() {
        if (web != null && ready) js("press", "back", null);
        else super.onBackPressed();
    }

    private void js(String fn, String action, KeyEvent e) {
        if (web == null) return;
        String meta = e == null ? "{}" : "{rc:" + e.getRepeatCount() + ",dev:" + e.getDeviceId() + ",fl:" + e.getFlags() + ",dt:" + (e.getEventTime() - e.getDownTime()) + "}";
        web.evaluateJavascript("window.TVInput&&window.TVInput." + fn + "('" + action + "'," + meta + ")", null);
    }

    private final class Bridge {
        @JavascriptInterface
        public void exit() {
            runOnUiThread(new Runnable() { public void run() { finish(); } });
        }

        @JavascriptInterface
        public void appReady() {
            runOnUiThread(hideSplash);
        }

        @JavascriptInterface
        public void keepScreenOn(final boolean on) {
            runOnUiThread(new Runnable() {
                public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public boolean isLowRam() {
            ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
            if (am == null) return false;
            ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(mi);
            return am.isLowRamDevice() || mi.totalMem <= 2300000000L;
        }
    }

    @SuppressWarnings("deprecation")
    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    private int chromeMajor() {
        try {
            Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(WebSettings.getDefaultUserAgent(this));
            if (m.find()) return Integer.parseInt(m.group(1));
        } catch (Throwable ignored) { }
        return -1;
    }

    private void showMessage(String text) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextColor(Color.WHITE);
        t.setTextSize(26);
        t.setGravity(Gravity.CENTER);
        t.setPadding(120, 60, 120, 60);
        setContentView(t);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (web != null) {
            ViewGroup p = (ViewGroup) web.getParent();
            if (p != null) p.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
