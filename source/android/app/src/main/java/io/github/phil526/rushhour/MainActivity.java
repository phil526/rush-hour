package io.github.phil526.rushhour;

import android.content.pm.ApplicationInfo;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/**
 * Rush Hour's Android shell: the web game (dist/index.html, copied in by `npx cap sync android`) in a full-screen
 * WebView. Everything about the game itself lives in the web code; this file only does what a web page cannot.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // a run can last minutes with only tilts and taps: do not let the screen dim or lock
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        // draw under a camera cut-out; the game keeps its buttons clear of it with the safe-area insets
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        // Test builds only: scripts/android-check.mjs starts the app with `--es rushHourQuery "test&seed=5"` so
        // that the game page opens with its test switches (see src/main.ts). A store build ignores it.
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0 && getIntent() != null) {
            String query = getIntent().getStringExtra("rushHourQuery");
            if (query != null && query.matches("[A-Za-z0-9=&_-]{1,80}") && bridge != null && bridge.getWebView() != null) {
                bridge.getWebView().loadUrl("https://localhost/?" + query);
            }
        }

        // Back: the game pauses a run, closes a panel or leaves a screen (window.rushHourBack in src/main.ts).
        // On the home screen with nothing open it answers false, and the app drops into the background
        // without closing, so a tap on its icon carries straight on.
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    if (bridge == null || bridge.getWebView() == null) {
                        moveTaskToBack(true);
                        return;
                    }
                    bridge
                        .getWebView()
                        .evaluateJavascript(
                            "(function(){try{return !!(window.rushHourBack&&window.rushHourBack())}catch(e){return false}})()",
                            value -> {
                                if (!"true".equals(value)) moveTaskToBack(true);
                            }
                        );
                }
            }
        );
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    /** Full screen: the status and navigation bars stay away until the player swipes in from an edge. */
    private void hideBars() {
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
    }
}
