package com.guia.paris;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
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
  static final int MAX_EDGE = 1568;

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

  /** Foto reducida a MAX_EDGE px en JPEG, sobre fondo blanco. Lo hace Android: el canvas del WebView puede devolverla en negro. */
  static String jpegB64(MainActivity a, Uri u) throws Exception {
    BitmapFactory.Options o = new BitmapFactory.Options();
    o.inJustDecodeBounds = true;
    InputStream in = a.getContentResolver().openInputStream(u);
    BitmapFactory.decodeStream(in, null, o);
    in.close();
    if (o.outWidth <= 0 || o.outHeight <= 0) return null;
    int s = 1;
    while (Math.max(o.outWidth, o.outHeight) / (s * 2) >= MAX_EDGE) s *= 2;
    BitmapFactory.Options o2 = new BitmapFactory.Options();
    o2.inSampleSize = s;
    in = a.getContentResolver().openInputStream(u);
    Bitmap b = BitmapFactory.decodeStream(in, null, o2);
    in.close();
    if (b == null) return null;
    float k = Math.min(1f, (float) MAX_EDGE / Math.max(b.getWidth(), b.getHeight()));
    int w = Math.max(1, Math.round(b.getWidth() * k)), h = Math.max(1, Math.round(b.getHeight() * k));
    Bitmap out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
    Canvas c = new Canvas(out);
    c.drawColor(Color.WHITE);
    c.drawBitmap(b, null, new Rect(0, 0, w, h), new Paint(Paint.FILTER_BITMAP_FLAG));
    b.recycle();
    ByteArrayOutputStream bo = new ByteArrayOutputStream();
    out.compress(Bitmap.CompressFormat.JPEG, 85, bo);
    out.recycle();
    return Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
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
          if (mime.startsWith("image/")) {
            try {
              String j = jpegB64(a, u);
              if (j != null) {
                MainActivity.access$900(a, "window.onFile&&onFile(" + q(name) + ",\"image/jpeg+scaled\",\"" + j + "\")");
                sent++;
                continue;
              }
            } catch (Throwable e) {
              // si Android no sabe abrirla, se intenta como archivo normal
            }
          }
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
