.class Lcom/guia/paris/MainActivity$4;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity;->deliverPhoto(Landroid/net/Uri;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lcom/guia/paris/MainActivity;

.field final synthetic val$uri:Landroid/net/Uri;


# direct methods
.method constructor <init>(Lcom/guia/paris/MainActivity;Landroid/net/Uri;)V
    .registers 3
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()V"
        }
    .end annotation

    .line 325
    iput-object p1, p0, Lcom/guia/paris/MainActivity$4;->this$0:Lcom/guia/paris/MainActivity;

    iput-object p2, p0, Lcom/guia/paris/MainActivity$4;->val$uri:Landroid/net/Uri;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .registers 13

    const-string v0, ""

    .line 329
    :try_start_2
    new-instance v1, Landroid/graphics/BitmapFactory$Options;

    invoke-direct {v1}, Landroid/graphics/BitmapFactory$Options;-><init>()V

    const/4 v2, 0x1

    .line 330
    iput-boolean v2, v1, Landroid/graphics/BitmapFactory$Options;->inJustDecodeBounds:Z

    .line 331
    iget-object v3, p0, Lcom/guia/paris/MainActivity$4;->this$0:Lcom/guia/paris/MainActivity;

    invoke-virtual {v3}, Lcom/guia/paris/MainActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object v3

    iget-object v4, p0, Lcom/guia/paris/MainActivity$4;->val$uri:Landroid/net/Uri;

    invoke-virtual {v3, v4}, Landroid/content/ContentResolver;->openInputStream(Landroid/net/Uri;)Ljava/io/InputStream;

    move-result-object v3

    const/4 v4, 0x0

    .line 332
    invoke-static {v3, v4, v1}, Landroid/graphics/BitmapFactory;->decodeStream(Ljava/io/InputStream;Landroid/graphics/Rect;Landroid/graphics/BitmapFactory$Options;)Landroid/graphics/Bitmap;

    .line 333
    invoke-virtual {v3}, Ljava/io/InputStream;->close()V

    move v3, v2

    .line 335
    :goto_1e
    iget v5, v1, Landroid/graphics/BitmapFactory$Options;->outWidth:I

    iget v6, v1, Landroid/graphics/BitmapFactory$Options;->outHeight:I

    invoke-static {v5, v6}, Ljava/lang/Math;->max(II)I

    move-result v5

    mul-int/lit8 v6, v3, 0x2

    div-int/2addr v5, v6

    const/16 v7, 0x620

    if-lt v5, v7, :cond_2f

    move v3, v6

    goto :goto_1e

    .line 336
    :cond_2f
    new-instance v1, Landroid/graphics/BitmapFactory$Options;

    invoke-direct {v1}, Landroid/graphics/BitmapFactory$Options;-><init>()V

    .line 337
    iput v3, v1, Landroid/graphics/BitmapFactory$Options;->inSampleSize:I

    .line 338
    iget-object v3, p0, Lcom/guia/paris/MainActivity$4;->this$0:Lcom/guia/paris/MainActivity;

    invoke-virtual {v3}, Lcom/guia/paris/MainActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object v3

    iget-object v5, p0, Lcom/guia/paris/MainActivity$4;->val$uri:Landroid/net/Uri;

    invoke-virtual {v3, v5}, Landroid/content/ContentResolver;->openInputStream(Landroid/net/Uri;)Ljava/io/InputStream;

    move-result-object v3

    .line 339
    invoke-static {v3, v4, v1}, Landroid/graphics/BitmapFactory;->decodeStream(Ljava/io/InputStream;Landroid/graphics/Rect;Landroid/graphics/BitmapFactory$Options;)Landroid/graphics/Bitmap;

    move-result-object v5

    .line 340
    invoke-virtual {v3}, Ljava/io/InputStream;->close()V
    :try_end_49
    .catchall {:try_start_2 .. :try_end_49} :catchall_c4

    if-eqz v5, :cond_c4

    const/4 v1, 0x0

    .line 344
    :try_start_4c
    iget-object v3, p0, Lcom/guia/paris/MainActivity$4;->this$0:Lcom/guia/paris/MainActivity;

    invoke-virtual {v3}, Lcom/guia/paris/MainActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object v3

    iget-object v4, p0, Lcom/guia/paris/MainActivity$4;->val$uri:Landroid/net/Uri;

    invoke-virtual {v3, v4}, Landroid/content/ContentResolver;->openInputStream(Landroid/net/Uri;)Ljava/io/InputStream;

    move-result-object v3

    .line 345
    new-instance v4, Landroid/media/ExifInterface;

    invoke-direct {v4, v3}, Landroid/media/ExifInterface;-><init>(Ljava/io/InputStream;)V

    const-string v6, "Orientation"

    invoke-virtual {v4, v6, v2}, Landroid/media/ExifInterface;->getAttributeInt(Ljava/lang/String;I)I

    move-result v2

    .line 346
    invoke-virtual {v3}, Ljava/io/InputStream;->close()V
    :try_end_66
    .catch Ljava/lang/Exception; {:try_start_4c .. :try_end_66} :catch_78
    .catchall {:try_start_4c .. :try_end_66} :catchall_c4

    const/4 v3, 0x6

    if-ne v2, v3, :cond_6c

    const/16 v1, 0x5a

    goto :goto_78

    :cond_6c
    const/4 v3, 0x3

    if-ne v2, v3, :cond_72

    const/16 v1, 0xb4

    goto :goto_78

    :cond_72
    const/16 v3, 0x8

    if-ne v2, v3, :cond_78

    const/16 v1, 0x10e

    .line 351
    :catch_78
    :cond_78
    :goto_78
    :try_start_78
    invoke-virtual {v5}, Landroid/graphics/Bitmap;->getWidth()I

    move-result v2

    invoke-virtual {v5}, Landroid/graphics/Bitmap;->getHeight()I

    move-result v3

    invoke-static {v2, v3}, Ljava/lang/Math;->max(II)I

    move-result v2

    int-to-float v2, v2

    const/high16 v3, 0x44c40000    # 1568.0f

    div-float/2addr v3, v2

    const/high16 v2, 0x3f800000    # 1.0f

    invoke-static {v2, v3}, Ljava/lang/Math;->min(FF)F

    move-result v3

    cmpg-float v2, v3, v2

    if-ltz v2, :cond_94

    if-eqz v1, :cond_af

    .line 353
    :cond_94
    new-instance v10, Landroid/graphics/Matrix;

    invoke-direct {v10}, Landroid/graphics/Matrix;-><init>()V

    .line 354
    invoke-virtual {v10, v3, v3}, Landroid/graphics/Matrix;->postScale(FF)Z

    int-to-float v1, v1

    .line 355
    invoke-virtual {v10, v1}, Landroid/graphics/Matrix;->postRotate(F)Z

    const/4 v6, 0x0

    const/4 v7, 0x0

    .line 356
    invoke-virtual {v5}, Landroid/graphics/Bitmap;->getWidth()I

    move-result v8

    invoke-virtual {v5}, Landroid/graphics/Bitmap;->getHeight()I

    move-result v9

    const/4 v11, 0x1

    invoke-static/range {v5 .. v11}, Landroid/graphics/Bitmap;->createBitmap(Landroid/graphics/Bitmap;IIIILandroid/graphics/Matrix;Z)Landroid/graphics/Bitmap;

    move-result-object v5

    .line 358
    :cond_af
    new-instance v1, Ljava/io/ByteArrayOutputStream;

    invoke-direct {v1}, Ljava/io/ByteArrayOutputStream;-><init>()V

    .line 359
    sget-object v2, Landroid/graphics/Bitmap$CompressFormat;->JPEG:Landroid/graphics/Bitmap$CompressFormat;

    const/16 v3, 0x52

    invoke-virtual {v5, v2, v3, v1}, Landroid/graphics/Bitmap;->compress(Landroid/graphics/Bitmap$CompressFormat;ILjava/io/OutputStream;)Z

    .line 360
    invoke-virtual {v1}, Ljava/io/ByteArrayOutputStream;->toByteArray()[B

    move-result-object v1

    const/4 v2, 0x2

    invoke-static {v1, v2}, Landroid/util/Base64;->encodeToString([BI)Ljava/lang/String;

    move-result-object v0
    :try_end_c4
    .catchall {:try_start_78 .. :try_end_c4} :catchall_c4

    .line 365
    :catchall_c4
    :cond_c4
    iget-object v1, p0, Lcom/guia/paris/MainActivity$4;->this$0:Lcom/guia/paris/MainActivity;

    new-instance v2, Ljava/lang/StringBuilder;

    const-string v3, "window.onPhoto&&onPhoto("

    invoke-direct {v2, v3}, Ljava/lang/StringBuilder;-><init>(Ljava/lang/String;)V

    # invokes: Lcom/guia/paris/MainActivity;->q(Ljava/lang/String;)Ljava/lang/String;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$1400(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v2, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v0, ")"

    invoke-virtual {v2, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v2}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v0

    # invokes: Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V
    invoke-static {v1, v0}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V

    return-void
.end method
