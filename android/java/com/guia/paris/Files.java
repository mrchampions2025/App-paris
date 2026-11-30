package com.guia.paris;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;

/** Adjuntos del asistente: elige varias fotos o documentos y los pasa a la página en base64. */
public final class Files {
  static final int REQ_FILES = 0x18;
  static final long MAX_BYTES = 12L * 1024 * 1024;

  private Files() {}

  /** Texto como cadena de JavaScript entre comillas. */
  static String q(String s) {
    StringBuilder b = new StringBuilder("\"");
    for (int k = 0; k < s.length(); k++) {
      char ch = s.charAt(k);
      if (ch == '"' || ch == '\\') b.append('\\').append(ch);
      else if (ch < 0x20 || ch == 0x2028 || ch == 0x2029) b.append(String.format("\\u%04x", (int) ch));
      else b.append(ch);
    }
    return b.append('"').toString();
  }

  /** Lo llama Android.pickFiles(soloFotos) desde la página, en cualquier hilo. */
  public static void pick(final MainActivity a, final boolean imagesOnly) {
    a.runOnUiThread(new Runnable() {
      public void run() {
        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(imagesOnly ? "image/*" : "*/*");
        if (!imagesOnly) {
          i.putExtra("android.intent.extra.MIME_TYPES", new String[] {
              "application/pdf", "image/*", "text/*", "application/json", "application/xml" });
        }
        i.putExtra("android.intent.extra.ALLOW_MULTIPLE", true);
        try {
          a.startActivityForResult(Intent.createChooser(i, imagesOnly ? "Elige fotos" : "Elige archivos"), REQ_FILES);
        } catch (Exception e) {
          Toast.makeText(a, "No se pudo abrir el selector de archivos", Toast.LENGTH_LONG).show();
          MainActivity.access$900(a, "window.onFilesDone&&onFilesDone(0)");
        }
      }
    });
  }

  /** Desde onActivityResult. Devuelve true si el resultado era nuestro. */
  public static boolean result(final MainActivity a, int req, int res, Intent data) {
    if (req != REQ_FILES) return false;
    final ArrayList<Uri> uris = new ArrayList<Uri>();
    if (res == Activity.RESULT_OK && data != null) {
      ClipData clip = data.getClipData();
      if (clip != null) {
        for (int k = 0; k < clip.getItemCount(); k++) {
          Uri u = clip.getItemAt(k).getUri();
          if (u != null) uris.add(u);
        }
      } else if (data.getData() != null) {
        uris.add(data.getData());
      }
    }
    new Thread(new Runnable() {
      public void run() {
        int sent = 0;
        for (Uri u : uris) {
          String name = "archivo";
          long size = -1;
          Cursor c = null;
          try {
            c = a.getContentResolver().query(u, null, null, null, null);
            if (c != null && c.moveToFirst()) {
              int n = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
              int s = c.getColumnIndex(OpenableColumns.SIZE);
              if (n >= 0 && c.getString(n) != null) name = c.getString(n);
              if (s >= 0 && !c.isNull(s)) size = c.getLong(s);
            }
          } catch (Exception e) {
            // sin nombre ni tamaño: seguimos con los valores por defecto
          } finally {
            if (c != null) c.close();
          }
          String mime = a.getContentResolver().getType(u);
          if (mime == null) mime = "application/octet-stream";
          if (size > MAX_BYTES) {
            MainActivity.access$900(a, "window.onFileError&&onFileError(" + q(name) + ",\"grande\")");
            continue;
          }
          try {
            InputStream in = a.getContentResolver().openInputStream(u);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            int r;
            boolean tooBig = false;
            while ((r = in.read(buf)) > 0) {
              out.write(buf, 0, r);
              if (out.size() > MAX_BYTES) { tooBig = true; break; }
            }
            in.close();
            if (tooBig) {
              MainActivity.access$900(a, "window.onFileError&&onFileError(" + q(name) + ",\"grande\")");
              continue;
            }
            String b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
            MainActivity.access$900(a, "window.onFile&&onFile(" + q(name) + "," + q(mime) + ",\"" + b64 + "\")");
            sent++;
          } catch (Throwable e) {
            MainActivity.access$900(a, "window.onFileError&&onFileError(" + q(name) + ",\"leer\")");
          }
        }
        MainActivity.access$900(a, "window.onFilesDone&&onFilesDone(" + sent + ")");
      }
    }).start();
    return true;
  }
}
