/*
 * Cliente de WebView que sirve EXCLUSIVAMENTE los assets del APK.
 *
 * Hace a mano lo que haría androidx.webkit.WebViewAssetLoader, porque el
 * producto declara cero dependencias. Dos efectos buscados:
 *  1. los recursos salen de un origen https sintético, así que los módulos ES
 *     cargan igual que en la extensión;
 *  2. cualquier petición que no sea a ese origen se responde con 403 vacío, de
 *     modo que la app no puede hablar con la red aunque alguien lo intente.
 */
package dev.rootcause.chromeos;

import android.content.res.AssetManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Locale;

final class AssetOnlyClient extends WebViewClient {

    private final AssetManager assets;
    private final String base;

    AssetOnlyClient(AssetManager assets, String base) {
        this.assets = assets;
        this.base = base;
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        // Ninguna navegación fuera del propio paquete, ni en una pestaña nueva.
        return !request.getUrl().toString().startsWith(base);
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        String url = request.getUrl().toString();
        if (!url.startsWith(base) || !"GET".equalsIgnoreCase(request.getMethod())) {
            return blocked();
        }
        String path = url.substring(base.length());
        int cut = path.indexOf('?');
        if (cut >= 0) {
            path = path.substring(0, cut);
        }
        if (path.isEmpty()) {
            path = "index.html";
        }
        if (path.contains("..")) {
            return blocked();
        }
        try {
            InputStream stream = assets.open(path);
            WebResourceResponse response =
                    new WebResourceResponse(mimeOf(path), "utf-8", 200, "OK",
                            Collections.<String, String>emptyMap(), stream);
            return response;
        } catch (IOException missing) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    Collections.<String, String>emptyMap(), empty());
        }
    }

    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "utf-8", 403, "Forbidden",
                Collections.<String, String>emptyMap(), empty());
    }

    private static InputStream empty() {
        return new ByteArrayInputStream(new byte[0]);
    }

    private static String mimeOf(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".mjs") || lower.endsWith(".js")) return "text/javascript";
        if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }
}
