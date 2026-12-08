/*
 * Puente de lectura al CONTENEDOR Android. No al ChromeOS anfitrión.
 *
 * En ChromeOS las apps de Android corren en ARCVM, aislado del anfitrión. Lo
 * que se lee aquí —/proc del propio proceso y StatFs del directorio de datos—
 * describe ese contenedor y nada más. El motor de reglas lo deja escrito en
 * cada informe con el hallazgo `container-not-host`.
 *
 * Métodos de sólo lectura, sin argumentos y sin permisos. No se expone ninguna
 * ruta elegida por el JavaScript, así que no hay superficie para pedir otros
 * ficheros desde la página.
 */
package dev.rootcause.chromeos;

import android.content.Context;
import android.os.Build;
import android.os.StatFs;
import android.webkit.JavascriptInterface;

import java.io.IOException;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.nio.charset.StandardCharsets;

final class ContainerBridge {

    private static final int LIMIT = 512 * 1024;

    private final Context context;

    ContainerBridge(Context context) {
        this.context = context;
    }

    @JavascriptInterface
    public String procStat() {
        return readFixed("/proc/stat");
    }

    @JavascriptInterface
    public String meminfo() {
        return readFixed("/proc/meminfo");
    }

    @JavascriptInterface
    public String architecture() {
        String[] abis = Build.SUPPORTED_ABIS;
        return abis != null && abis.length > 0 ? abis[0] : "unknown";
    }

    @JavascriptInterface
    public long storageCapacity() {
        File data = context.getFilesDir();
        if (data == null) {
            return 0L;
        }
        StatFs stat = new StatFs(data.getAbsolutePath());
        return stat.getBlockCountLong() * stat.getBlockSizeLong();
    }

    /** Lee uno de los dos ficheros permitidos, acotado, o devuelve cadena vacía. */
    private static String readFixed(String path) {
        if (!"/proc/stat".equals(path) && !"/proc/meminfo".equals(path)) {
            return "";
        }
        InputStream stream = null;
        try {
            stream = new FileInputStream(path);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int read;
            while ((read = stream.read(chunk)) > 0 && out.size() < LIMIT) {
                out.write(chunk, 0, read);
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        } catch (IOException failure) {
            return "";
        } finally {
            if (stream != null) {
                try {
                    stream.close();
                } catch (IOException ignored) {
                    // Cerrar no debe cambiar el resultado de la lectura.
                }
            }
        }
    }
}
