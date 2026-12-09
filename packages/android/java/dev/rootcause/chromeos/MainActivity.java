/*
 * RootCause ChromeOS Inspector — modalidad Android (APK).
 *
 * El panel es el mismo HTML/JS que la extensión; aquí sólo se le da una
 * ventana y un puente de lectura al contenedor. La actividad no declara
 * permisos y no abre la red: el cliente del WebView sirve los recursos desde
 * los assets del propio APK y rechaza cualquier otra petición.
 */
package dev.rootcause.chromeos;

import android.app.Activity;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebSettings;
import android.webkit.WebView;

public final class MainActivity extends Activity {

    /** Origen https sintético: los módulos ES no cargan desde file://. */
    static final String BASE = "https://appassets.rootcause.invalid/";

    private WebView view;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);

        view = new WebView(this);
        view.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setGeolocationEnabled(false);
        settings.setSaveFormData(false);
        settings.setBlockNetworkLoads(true);
        settings.setBlockNetworkImage(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setSupportMultipleWindows(false);

        view.setWebViewClient(new AssetOnlyClient(getAssets(), BASE));
        view.addJavascriptInterface(new ContainerBridge(this), "RootCauseContainer");

        // En un Chromebook se usa con teclado y raton: el WebView tiene que
        // poder tomar el foco para que el tabulador y las flechas recorran el
        // panel igual que en la extension.
        view.setFocusable(true);
        view.setFocusableInTouchMode(true);

        setContentView(view);
        view.requestFocus();
        if (state == null) {
            view.loadUrl(BASE + "index.html");
        } else {
            view.restoreState(state);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        view.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (view.canGoBack()) {
            view.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (view != null) {
            view.destroy();
            view = null;
        }
        super.onDestroy();
    }
}
