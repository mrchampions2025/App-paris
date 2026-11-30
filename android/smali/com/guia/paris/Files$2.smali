.class Lcom/guia/paris/Files$2;
.super Ljava/lang/Object;
.source "Files.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/Files;->result(Lcom/guia/paris/MainActivity;IILandroid/content/Intent;)Z
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic val$a:Lcom/guia/paris/MainActivity;

.field final synthetic val$uris:Ljava/util/ArrayList;


# direct methods
.method constructor <init>(Ljava/util/ArrayList;Lcom/guia/paris/MainActivity;)V
    .registers 3
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()V"
        }
    .end annotation

    .prologue
    .line 107
    iput-object p1, p0, Lcom/guia/paris/Files$2;->val$uris:Ljava/util/ArrayList;

    iput-object p2, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .registers 15

    .prologue
    .line 109
    const/4 v0, 0x0

    .line 110
    iget-object v1, p0, Lcom/guia/paris/Files$2;->val$uris:Ljava/util/ArrayList;

    invoke-virtual {v1}, Ljava/util/ArrayList;->iterator()Ljava/util/Iterator;

    move-result-object v11

    move v6, v0

    :goto_8
    invoke-interface {v11}, Ljava/util/Iterator;->hasNext()Z

    move-result v0

    if-eqz v0, :cond_1a8

    invoke-interface {v11}, Ljava/util/Iterator;->next()Ljava/lang/Object;

    move-result-object v1

    check-cast v1, Landroid/net/Uri;

    .line 111
    const-string v10, "archivo"

    .line 112
    const-wide/16 v8, -0x1

    .line 113
    const/4 v7, 0x0

    .line 115
    :try_start_19
    iget-object v0, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    invoke-virtual {v0}, Lcom/guia/paris/MainActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object v0

    const/4 v2, 0x0

    const/4 v3, 0x0

    const/4 v4, 0x0

    const/4 v5, 0x0

    invoke-virtual/range {v0 .. v5}, Landroid/content/ContentResolver;->query(Landroid/net/Uri;[Ljava/lang/String;Ljava/lang/String;[Ljava/lang/String;Ljava/lang/String;)Landroid/database/Cursor;
    :try_end_26
    .catch Ljava/lang/Exception; {:try_start_19 .. :try_end_26} :catch_a9
    .catchall {:try_start_19 .. :try_end_26} :catchall_b3

    move-result-object v4

    .line 116
    if-eqz v4, :cond_1dc

    :try_start_29
    invoke-interface {v4}, Landroid/database/Cursor;->moveToFirst()Z

    move-result v0

    if-eqz v0, :cond_1dc

    .line 117
    const-string v0, "_display_name"

    invoke-interface {v4, v0}, Landroid/database/Cursor;->getColumnIndex(Ljava/lang/String;)I

    move-result v0

    .line 118
    const-string v2, "_size"

    invoke-interface {v4, v2}, Landroid/database/Cursor;->getColumnIndex(Ljava/lang/String;)I

    move-result v2

    .line 119
    if-ltz v0, :cond_1d9

    invoke-interface {v4, v0}, Landroid/database/Cursor;->getString(I)Ljava/lang/String;

    move-result-object v3

    if-eqz v3, :cond_1d9

    invoke-interface {v4, v0}, Landroid/database/Cursor;->getString(I)Ljava/lang/String;
    :try_end_46
    .catch Ljava/lang/Exception; {:try_start_29 .. :try_end_46} :catch_1ca
    .catchall {:try_start_29 .. :try_end_46} :catchall_1c7

    move-result-object v10

    move-object v0, v10

    .line 120
    :goto_48
    if-ltz v2, :cond_1d6

    :try_start_4a
    invoke-interface {v4, v2}, Landroid/database/Cursor;->isNull(I)Z

    move-result v3

    if-nez v3, :cond_1d6

    invoke-interface {v4, v2}, Landroid/database/Cursor;->getLong(I)J
    :try_end_53
    .catch Ljava/lang/Exception; {:try_start_4a .. :try_end_53} :catch_1cf
    .catchall {:try_start_4a .. :try_end_53} :catchall_1c7

    move-result-wide v8

    move-wide v2, v8

    .line 125
    :goto_55
    if-eqz v4, :cond_5a

    invoke-interface {v4}, Landroid/database/Cursor;->close()V

    .line 127
    :cond_5a
    :goto_5a
    iget-object v4, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    invoke-virtual {v4}, Lcom/guia/paris/MainActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object v4

    invoke-virtual {v4, v1}, Landroid/content/ContentResolver;->getType(Landroid/net/Uri;)Ljava/lang/String;

    move-result-object v4

    .line 128
    if-nez v4, :cond_68

    const-string v4, "application/octet-stream"

    .line 129
    :cond_68
    const-string v5, "image/"

    invoke-virtual {v4, v5}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z

    move-result v5

    if-eqz v5, :cond_bc

    .line 131
    :try_start_70
    iget-object v5, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    invoke-static {v5, v1}, Lcom/guia/paris/Files;->jpegB64(Lcom/guia/paris/MainActivity;Landroid/net/Uri;)Ljava/lang/String;

    move-result-object v5

    .line 132
    if-eqz v5, :cond_bc

    .line 133
    iget-object v7, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    new-instance v8, Ljava/lang/StringBuilder;

    invoke-direct {v8}, Ljava/lang/StringBuilder;-><init>()V

    const-string v9, "window.onFile&&onFile("

    invoke-virtual {v8, v9}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v8

    invoke-static {v0}, Lcom/guia/paris/Files;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v9

    invoke-virtual {v8, v9}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v8

    const-string v9, ",\"image/jpeg+scaled\",\""

    invoke-virtual {v8, v9}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v8

    invoke-virtual {v8, v5}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v5

    const-string v8, "\")"

    invoke-virtual {v5, v8}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v5

    invoke-virtual {v5}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v5

    invoke-static {v7, v5}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V
    :try_end_a4
    .catch Ljava/lang/Throwable; {:try_start_70 .. :try_end_a4} :catch_bb

    .line 134
    add-int/lit8 v0, v6, 0x1

    move v6, v0

    .line 135
    goto/16 :goto_8

    .line 122
    :catch_a9
    move-exception v0

    move-object v2, v7

    move-object v0, v10

    .line 125
    :goto_ac
    if-eqz v2, :cond_1d3

    invoke-interface {v2}, Landroid/database/Cursor;->close()V

    move-wide v2, v8

    goto :goto_5a

    :catchall_b3
    move-exception v0

    move-object v4, v7

    :goto_b5
    if-eqz v4, :cond_ba

    invoke-interface {v4}, Landroid/database/Cursor;->close()V

    .line 126
    :cond_ba
    throw v0

    .line 137
    :catch_bb
    move-exception v5

    .line 141
    :cond_bc
    const-wide/32 v8, 0xc00000

    cmp-long v2, v2, v8

    if-lez v2, :cond_e7

    .line 142
    iget-object v1, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    new-instance v2, Ljava/lang/StringBuilder;

    invoke-direct {v2}, Ljava/lang/StringBuilder;-><init>()V

    const-string v3, "window.onFileError&&onFileError("

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v2

    invoke-static {v0}, Lcom/guia/paris/Files;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v2, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    const-string v2, ",\"grande\")"

    invoke-virtual {v0, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    invoke-virtual {v0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v0

    invoke-static {v1, v0}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V

    goto/16 :goto_8

    .line 146
    :cond_e7
    :try_start_e7
    iget-object v2, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    invoke-virtual {v2}, Lcom/guia/paris/MainActivity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object v2

    invoke-virtual {v2, v1}, Landroid/content/ContentResolver;->openInputStream(Landroid/net/Uri;)Ljava/io/InputStream;

    move-result-object v2

    .line 147
    new-instance v3, Ljava/io/ByteArrayOutputStream;

    invoke-direct {v3}, Ljava/io/ByteArrayOutputStream;-><init>()V

    .line 148
    const/high16 v1, 0x10000

    new-array v5, v1, [B

    .line 150
    const/4 v1, 0x0

    .line 151
    :cond_fb
    invoke-virtual {v2, v5}, Ljava/io/InputStream;->read([B)I

    move-result v7

    if-lez v7, :cond_112

    .line 152
    const/4 v8, 0x0

    invoke-virtual {v3, v5, v8, v7}, Ljava/io/ByteArrayOutputStream;->write([BII)V

    .line 153
    invoke-virtual {v3}, Ljava/io/ByteArrayOutputStream;->size()I

    move-result v7

    int-to-long v8, v7

    const-wide/32 v12, 0xc00000

    cmp-long v7, v8, v12

    if-lez v7, :cond_fb

    const/4 v1, 0x1

    .line 155
    :cond_112
    invoke-virtual {v2}, Ljava/io/InputStream;->close()V

    .line 156
    if-eqz v1, :cond_162

    .line 157
    iget-object v1, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    new-instance v2, Ljava/lang/StringBuilder;

    invoke-direct {v2}, Ljava/lang/StringBuilder;-><init>()V

    const-string v3, "window.onFileError&&onFileError("

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v2

    invoke-static {v0}, Lcom/guia/paris/Files;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v3

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v2

    const-string v3, ",\"grande\")"

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v2

    invoke-virtual {v2}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v2

    invoke-static {v1, v2}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V
    :try_end_139
    .catch Ljava/lang/Throwable; {:try_start_e7 .. :try_end_139} :catch_13b

    goto/16 :goto_8

    .line 163
    :catch_13b
    move-exception v1

    .line 164
    iget-object v1, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    new-instance v2, Ljava/lang/StringBuilder;

    invoke-direct {v2}, Ljava/lang/StringBuilder;-><init>()V

    const-string v3, "window.onFileError&&onFileError("

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v2

    invoke-static {v0}, Lcom/guia/paris/Files;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v2, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    const-string v2, ",\"leer\")"

    invoke-virtual {v0, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v0

    invoke-virtual {v0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v0

    invoke-static {v1, v0}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V

    move v0, v6

    :goto_15f
    move v6, v0

    .line 166
    goto/16 :goto_8

    .line 160
    :cond_162
    :try_start_162
    invoke-virtual {v3}, Ljava/io/ByteArrayOutputStream;->toByteArray()[B

    move-result-object v1

    const/4 v2, 0x2

    invoke-static {v1, v2}, Landroid/util/Base64;->encodeToString([BI)Ljava/lang/String;

    move-result-object v1

    .line 161
    iget-object v2, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    new-instance v3, Ljava/lang/StringBuilder;

    invoke-direct {v3}, Ljava/lang/StringBuilder;-><init>()V

    const-string v5, "window.onFile&&onFile("

    invoke-virtual {v3, v5}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v3

    invoke-static {v0}, Lcom/guia/paris/Files;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v5

    invoke-virtual {v3, v5}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v3

    const-string v5, ","

    invoke-virtual {v3, v5}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v3

    invoke-static {v4}, Lcom/guia/paris/Files;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v4

    invoke-virtual {v3, v4}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v3

    const-string v4, ",\""

    invoke-virtual {v3, v4}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v3

    invoke-virtual {v3, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v1

    const-string v3, "\")"

    invoke-virtual {v1, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v1

    invoke-virtual {v1}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v1

    invoke-static {v2, v1}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V
    :try_end_1a5
    .catch Ljava/lang/Throwable; {:try_start_162 .. :try_end_1a5} :catch_13b

    .line 162
    add-int/lit8 v0, v6, 0x1

    goto :goto_15f

    .line 167
    :cond_1a8
    iget-object v0, p0, Lcom/guia/paris/Files$2;->val$a:Lcom/guia/paris/MainActivity;

    new-instance v1, Ljava/lang/StringBuilder;

    invoke-direct {v1}, Ljava/lang/StringBuilder;-><init>()V

    const-string v2, "window.onFilesDone&&onFilesDone("

    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v1

    invoke-virtual {v1, v6}, Ljava/lang/StringBuilder;->append(I)Ljava/lang/StringBuilder;

    move-result-object v1

    const-string v2, ")"

    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    move-result-object v1

    invoke-virtual {v1}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v1

    invoke-static {v0, v1}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V

    .line 168
    return-void

    .line 125
    :catchall_1c7
    move-exception v0

    goto/16 :goto_b5

    .line 122
    :catch_1ca
    move-exception v0

    move-object v2, v4

    move-object v0, v10

    goto/16 :goto_ac

    :catch_1cf
    move-exception v2

    move-object v2, v4

    goto/16 :goto_ac

    :cond_1d3
    move-wide v2, v8

    goto/16 :goto_5a

    :cond_1d6
    move-wide v2, v8

    goto/16 :goto_55

    :cond_1d9
    move-object v0, v10

    goto/16 :goto_48

    :cond_1dc
    move-wide v2, v8

    move-object v0, v10

    goto/16 :goto_55
.end method
