.class Lcom/guia/paris/MainActivity$10;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity;->closeBrowser()V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$0:Lcom/guia/paris/MainActivity;


# direct methods
.method constructor <init>(Lcom/guia/paris/MainActivity;)V
    .registers 2

    .line 614
    iput-object p1, p0, Lcom/guia/paris/MainActivity$10;->this$0:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .registers 3

    .line 616
    iget-object v0, p0, Lcom/guia/paris/MainActivity$10;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->panel:Landroid/widget/LinearLayout;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$2500(Lcom/guia/paris/MainActivity;)Landroid/widget/LinearLayout;

    move-result-object v0

    const/16 v1, 0x8

    invoke-virtual {v0, v1}, Landroid/widget/LinearLayout;->setVisibility(I)V

    .line 617
    iget-object v0, p0, Lcom/guia/paris/MainActivity$10;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$1700(Lcom/guia/paris/MainActivity;)Landroid/webkit/WebView;

    move-result-object v0

    invoke-virtual {v0}, Landroid/webkit/WebView;->stopLoading()V

    .line 618
    iget-object v0, p0, Lcom/guia/paris/MainActivity$10;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$1700(Lcom/guia/paris/MainActivity;)Landroid/webkit/WebView;

    move-result-object v0

    const-string v1, "about:blank"

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V

    return-void
.end method
