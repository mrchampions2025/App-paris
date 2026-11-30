.class Lcom/guia/paris/MainActivity$9;
.super Landroid/webkit/WebChromeClient;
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

    .line 528
    iput-object p1, p0, Lcom/guia/paris/MainActivity$9;->this$0:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Landroid/webkit/WebChromeClient;-><init>()V

    return-void
.end method


# virtual methods
.method public onGeolocationPermissionsShowPrompt(Ljava/lang/String;Landroid/webkit/GeolocationPermissions$Callback;)V
    .registers 5

    .line 540
    iget-object v0, p0, Lcom/guia/paris/MainActivity$9;->this$0:Lcom/guia/paris/MainActivity;

    const-string v1, "android.permission.ACCESS_FINE_LOCATION"

    invoke-virtual {v0, v1}, Lcom/guia/paris/MainActivity;->checkSelfPermission(Ljava/lang/String;)I

    move-result v0

    if-nez v0, :cond_10

    const/4 v0, 0x1

    const/4 v1, 0x0

    .line 541
    invoke-interface {p2, p1, v0, v1}, Landroid/webkit/GeolocationPermissions$Callback;->invoke(Ljava/lang/String;ZZ)V

    goto :goto_26

    .line 543
    :cond_10
    iget-object v0, p0, Lcom/guia/paris/MainActivity$9;->this$0:Lcom/guia/paris/MainActivity;

    # setter for: Lcom/guia/paris/MainActivity;->geoOrigin:Ljava/lang/String;
    invoke-static {v0, p1}, Lcom/guia/paris/MainActivity;->access$2302(Lcom/guia/paris/MainActivity;Ljava/lang/String;)Ljava/lang/String;

    .line 544
    iget-object p1, p0, Lcom/guia/paris/MainActivity$9;->this$0:Lcom/guia/paris/MainActivity;

    # setter for: Lcom/guia/paris/MainActivity;->geoCallback:Landroid/webkit/GeolocationPermissions$Callback;
    invoke-static {p1, p2}, Lcom/guia/paris/MainActivity;->access$2402(Lcom/guia/paris/MainActivity;Landroid/webkit/GeolocationPermissions$Callback;)Landroid/webkit/GeolocationPermissions$Callback;

    .line 545
    iget-object p1, p0, Lcom/guia/paris/MainActivity$9;->this$0:Lcom/guia/paris/MainActivity;

    const-string p2, "android.permission.ACCESS_COARSE_LOCATION"

    filled-new-array {v1, p2}, [Ljava/lang/String;

    move-result-object p2

    const/4 v0, 0x7

    invoke-virtual {p1, p2, v0}, Lcom/guia/paris/MainActivity;->requestPermissions([Ljava/lang/String;I)V

    :goto_26
    return-void
.end method

.method public onProgressChanged(Landroid/webkit/WebView;I)V
    .registers 4

    .line 531
    iget-object p1, p0, Lcom/guia/paris/MainActivity$9;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->progress:Landroid/widget/ProgressBar;
    invoke-static {p1}, Lcom/guia/paris/MainActivity;->access$2100(Lcom/guia/paris/MainActivity;)Landroid/widget/ProgressBar;

    move-result-object p1

    invoke-virtual {p1, p2}, Landroid/widget/ProgressBar;->setProgress(I)V

    .line 532
    iget-object p1, p0, Lcom/guia/paris/MainActivity$9;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->progress:Landroid/widget/ProgressBar;
    invoke-static {p1}, Lcom/guia/paris/MainActivity;->access$2100(Lcom/guia/paris/MainActivity;)Landroid/widget/ProgressBar;

    move-result-object p1

    const/16 v0, 0x64

    if-lt p2, v0, :cond_15

    const/4 p2, 0x4

    goto :goto_16

    :cond_15
    const/4 p2, 0x0

    :goto_16
    invoke-virtual {p1, p2}, Landroid/widget/ProgressBar;->setVisibility(I)V

    return-void
.end method

.method public onReceivedTitle(Landroid/webkit/WebView;Ljava/lang/String;)V
    .registers 3

    if-eqz p2, :cond_13

    const-string p1, "about:"

    .line 536
    invoke-virtual {p2, p1}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z

    move-result p1

    if-nez p1, :cond_13

    iget-object p1, p0, Lcom/guia/paris/MainActivity$9;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->titleView:Landroid/widget/TextView;
    invoke-static {p1}, Lcom/guia/paris/MainActivity;->access$2200(Lcom/guia/paris/MainActivity;)Landroid/widget/TextView;

    move-result-object p1

    invoke-virtual {p1, p2}, Landroid/widget/TextView;->setText(Ljava/lang/CharSequence;)V

    :cond_13
    return-void
.end method
