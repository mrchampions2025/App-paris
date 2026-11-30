.class Lcom/guia/paris/MainActivity$8;
.super Landroid/webkit/WebViewClient;
.source "MainActivity.java"


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity;->buildBrowserPanel()Landroid/widget/LinearLayout;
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

    .line 515
    iput-object p1, p0, Lcom/guia/paris/MainActivity$8;->this$0:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Landroid/webkit/WebViewClient;-><init>()V

    return-void
.end method


# virtual methods
.method public onPageFinished(Landroid/webkit/WebView;Ljava/lang/String;)V
    .registers 4

    .line 522
    iget-object v0, p0, Lcom/guia/paris/MainActivity$8;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->clearHistoryOnLoad:Z
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$2000(Lcom/guia/paris/MainActivity;)Z

    move-result v0

    if-eqz v0, :cond_19

    const-string v0, "about:blank"

    invoke-virtual {v0, p2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result p2

    if-nez p2, :cond_19

    .line 523
    invoke-virtual {p1}, Landroid/webkit/WebView;->clearHistory()V

    .line 524
    iget-object p1, p0, Lcom/guia/paris/MainActivity$8;->this$0:Lcom/guia/paris/MainActivity;

    const/4 p2, 0x0

    # setter for: Lcom/guia/paris/MainActivity;->clearHistoryOnLoad:Z
    invoke-static {p1, p2}, Lcom/guia/paris/MainActivity;->access$2002(Lcom/guia/paris/MainActivity;Z)Z

    :cond_19
    return-void
.end method

.method public shouldOverrideUrlLoading(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Z
    .registers 4

    .line 518
    iget-object v0, p0, Lcom/guia/paris/MainActivity$8;->this$0:Lcom/guia/paris/MainActivity;

    invoke-interface {p2}, Landroid/webkit/WebResourceRequest;->getUrl()Landroid/net/Uri;

    move-result-object p2

    # invokes: Lcom/guia/paris/MainActivity;->routeFromBrowser(Landroid/webkit/WebView;Landroid/net/Uri;)Z
    invoke-static {v0, p1, p2}, Lcom/guia/paris/MainActivity;->access$1900(Lcom/guia/paris/MainActivity;Landroid/webkit/WebView;Landroid/net/Uri;)Z

    move-result p1

    return p1
.end method
