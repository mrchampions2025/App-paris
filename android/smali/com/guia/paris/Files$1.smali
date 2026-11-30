.class Lcom/guia/paris/Files$1;
.super Ljava/lang/Object;
.source "Files.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/Files;->pick(Lcom/guia/paris/MainActivity;Z)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic val$a:Lcom/guia/paris/MainActivity;

.field final synthetic val$imagesOnly:Z


# direct methods
.method constructor <init>(ZLcom/guia/paris/MainActivity;)V
    .registers 3
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()V"
        }
    .end annotation

    .prologue
    .line 72
    iput-boolean p1, p0, Lcom/guia/paris/Files$1;->val$imagesOnly:Z

    iput-object p2, p0, Lcom/guia/paris/Files$1;->val$a:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .registers 7

    .prologue
    const/4 v5, 0x1

    .line 74
    new-instance v1, Landroid/content/Intent;

    const-string v0, "android.intent.action.GET_CONTENT"

    invoke-direct {v1, v0}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    .line 75
    const-string v0, "android.intent.category.OPENABLE"

    invoke-virtual {v1, v0}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;

    .line 76
    iget-boolean v0, p0, Lcom/guia/paris/Files$1;->val$imagesOnly:Z

    if-eqz v0, :cond_51

    const-string v0, "image/*"

    :goto_13
    invoke-virtual {v1, v0}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;

    .line 77
    iget-boolean v0, p0, Lcom/guia/paris/Files$1;->val$imagesOnly:Z

    if-nez v0, :cond_3a

    .line 78
    const-string v0, "android.intent.extra.MIME_TYPES"

    const/4 v2, 0x5

    new-array v2, v2, [Ljava/lang/String;

    const/4 v3, 0x0

    const-string v4, "application/pdf"

    aput-object v4, v2, v3

    const-string v3, "image/*"

    aput-object v3, v2, v5

    const/4 v3, 0x2

    const-string v4, "text/*"

    aput-object v4, v2, v3

    const/4 v3, 0x3

    const-string v4, "application/json"

    aput-object v4, v2, v3

    const/4 v3, 0x4

    const-string v4, "application/xml"

    aput-object v4, v2, v3

    invoke-virtual {v1, v0, v2}, Landroid/content/Intent;->putExtra(Ljava/lang/String;[Ljava/lang/String;)Landroid/content/Intent;

    .line 81
    :cond_3a
    const-string v0, "android.intent.extra.ALLOW_MULTIPLE"

    invoke-virtual {v1, v0, v5}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Z)Landroid/content/Intent;

    .line 83
    :try_start_3f
    iget-object v2, p0, Lcom/guia/paris/Files$1;->val$a:Lcom/guia/paris/MainActivity;

    iget-boolean v0, p0, Lcom/guia/paris/Files$1;->val$imagesOnly:Z

    if-eqz v0, :cond_54

    const-string v0, "Elige fotos"

    :goto_47
    invoke-static {v1, v0}, Landroid/content/Intent;->createChooser(Landroid/content/Intent;Ljava/lang/CharSequence;)Landroid/content/Intent;

    move-result-object v0

    const/16 v1, 0x18

    invoke-virtual {v2, v0, v1}, Lcom/guia/paris/MainActivity;->startActivityForResult(Landroid/content/Intent;I)V
    :try_end_50
    .catch Ljava/lang/Exception; {:try_start_3f .. :try_end_50} :catch_57

    .line 88
    :goto_50
    return-void

    .line 76
    :cond_51
    const-string v0, "*/*"

    goto :goto_13

    .line 83
    :cond_54
    :try_start_54
    const-string v0, "Elige archivos"
    :try_end_56
    .catch Ljava/lang/Exception; {:try_start_54 .. :try_end_56} :catch_57

    goto :goto_47

    .line 84
    :catch_57
    move-exception v0

    .line 85
    iget-object v0, p0, Lcom/guia/paris/Files$1;->val$a:Lcom/guia/paris/MainActivity;

    const-string v1, "No se pudo abrir el selector de archivos"

    invoke-static {v0, v1, v5}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;

    move-result-object v0

    invoke-virtual {v0}, Landroid/widget/Toast;->show()V

    .line 86
    iget-object v0, p0, Lcom/guia/paris/Files$1;->val$a:Lcom/guia/paris/MainActivity;

    const-string v1, "window.onFilesDone&&onFilesDone(0)"

    invoke-static {v0, v1}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V

    goto :goto_50
.end method
