.class public final Lcom/guia/paris/Files;
.super Ljava/lang/Object;
.source "Files.java"


# static fields
.field static final MAX_BYTES:J = 0xc00000L

.field static final REQ_FILES:I = 0x18


# direct methods
.method private constructor <init>()V
    .registers 1

    .prologue
    .line 20
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method

.method public static pick(Lcom/guia/paris/MainActivity;Z)V
    .registers 3

    .prologue
    .line 36
    new-instance v0, Lcom/guia/paris/Files$1;

    invoke-direct {v0, p1, p0}, Lcom/guia/paris/Files$1;-><init>(ZLcom/guia/paris/MainActivity;)V

    invoke-virtual {p0, v0}, Lcom/guia/paris/MainActivity;->runOnUiThread(Ljava/lang/Runnable;)V

    .line 54
    return-void
.end method

.method static q(Ljava/lang/String;)Ljava/lang/String;
    .registers 9

    .prologue
    const/16 v7, 0x5c

    const/16 v6, 0x22

    const/4 v1, 0x0

    .line 24
    new-instance v2, Ljava/lang/StringBuilder;

    const-string v0, "\""

    invoke-direct {v2, v0}, Ljava/lang/StringBuilder;-><init>(Ljava/lang/String;)V

    move v0, v1

    .line 25
    :goto_d
    invoke-virtual {p0}, Ljava/lang/String;->length()I

    move-result v3

    if-ge v0, v3, :cond_48

    .line 26
    invoke-virtual {p0, v0}, Ljava/lang/String;->charAt(I)C

    move-result v3

    .line 27
    if-eq v3, v6, :cond_1b

    if-ne v3, v7, :cond_25

    :cond_1b
    invoke-virtual {v2, v7}, Ljava/lang/StringBuilder;->append(C)Ljava/lang/StringBuilder;

    move-result-object v4

    invoke-virtual {v4, v3}, Ljava/lang/StringBuilder;->append(C)Ljava/lang/StringBuilder;

    .line 25
    :goto_22
    add-int/lit8 v0, v0, 0x1

    goto :goto_d

    .line 28
    :cond_25
    const/16 v4, 0x20

    if-lt v3, v4, :cond_31

    const/16 v4, 0x2028

    if-eq v3, v4, :cond_31

    const/16 v4, 0x2029

    if-ne v3, v4, :cond_44

    :cond_31
    const-string v4, "\\u%04x"

    const/4 v5, 0x1

    new-array v5, v5, [Ljava/lang/Object;

    invoke-static {v3}, Ljava/lang/Integer;->valueOf(I)Ljava/lang/Integer;

    move-result-object v3

    aput-object v3, v5, v1

    invoke-static {v4, v5}, Ljava/lang/String;->format(Ljava/lang/String;[Ljava/lang/Object;)Ljava/lang/String;

    move-result-object v3

    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    goto :goto_22

    .line 29
    :cond_44
    invoke-virtual {v2, v3}, Ljava/lang/StringBuilder;->append(C)Ljava/lang/StringBuilder;

    goto :goto_22

    .line 31
    :cond_48
    invoke-virtual {v2, v6}, Ljava/lang/StringBuilder;->append(C)Ljava/lang/StringBuilder;

    move-result-object v0

    invoke-virtual {v0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v0

    return-object v0
.end method

.method public static result(Lcom/guia/paris/MainActivity;IILandroid/content/Intent;)Z
    .registers 8

    .prologue
    const/4 v0, 0x0

    .line 58
    const/16 v1, 0x18

    if-eq p1, v1, :cond_6

    .line 122
    :goto_5
    return v0

    .line 59
    :cond_6
    new-instance v1, Ljava/util/ArrayList;

    invoke-direct {v1}, Ljava/util/ArrayList;-><init>()V

    .line 60
    const/4 v2, -0x1

    if-ne p2, v2, :cond_39

    if-eqz p3, :cond_39

    .line 61
    invoke-virtual {p3}, Landroid/content/Intent;->getClipData()Landroid/content/ClipData;

    move-result-object v2

    .line 62
    if-eqz v2, :cond_2c

    .line 63
    :goto_16
    invoke-virtual {v2}, Landroid/content/ClipData;->getItemCount()I

    move-result v3

    if-ge v0, v3, :cond_39

    .line 64
    invoke-virtual {v2, v0}, Landroid/content/ClipData;->getItemAt(I)Landroid/content/ClipData$Item;

    move-result-object v3

    invoke-virtual {v3}, Landroid/content/ClipData$Item;->getUri()Landroid/net/Uri;

    move-result-object v3

    .line 65
    if-eqz v3, :cond_29

    invoke-virtual {v1, v3}, Ljava/util/ArrayList;->add(Ljava/lang/Object;)Z

    .line 63
    :cond_29
    add-int/lit8 v0, v0, 0x1

    goto :goto_16

    .line 67
    :cond_2c
    invoke-virtual {p3}, Landroid/content/Intent;->getData()Landroid/net/Uri;

    move-result-object v0

    if-eqz v0, :cond_39

    .line 68
    invoke-virtual {p3}, Landroid/content/Intent;->getData()Landroid/net/Uri;

    move-result-object v0

    invoke-virtual {v1, v0}, Ljava/util/ArrayList;->add(Ljava/lang/Object;)Z

    .line 71
    :cond_39
    new-instance v0, Ljava/lang/Thread;

    new-instance v2, Lcom/guia/paris/Files$2;

    invoke-direct {v2, v1, p0}, Lcom/guia/paris/Files$2;-><init>(Ljava/util/ArrayList;Lcom/guia/paris/MainActivity;)V

    invoke-direct {v0, v2}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;)V

    .line 121
    invoke-virtual {v0}, Ljava/lang/Thread;->start()V

    .line 122
    const/4 v0, 0x1

    goto :goto_5
.end method
