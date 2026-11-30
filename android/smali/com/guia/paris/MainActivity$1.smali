.class Lcom/guia/paris/MainActivity$1;
.super Landroid/webkit/WebViewClient;
.source "MainActivity.java"


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity;->onCreate(Landroid/os/Bundle;)V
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

    .line 108
    iput-object p1, p0, Lcom/guia/paris/MainActivity$1;->this$0:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Landroid/webkit/WebViewClient;-><init>()V

    return-void
.end method


# virtual methods
.method public shouldOverrideUrlLoading(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Z
    .registers 3

    .line 111
    iget-object p1, p0, Lcom/guia/paris/MainActivity$1;->this$0:Lcom/guia/paris/MainActivity;

    invoke-interface {p2}, Landroid/webkit/WebResourceRequest;->getUrl()Landroid/net/Uri;

    move-result-object p2

    # invokes: Lcom/guia/paris/MainActivity;->routeFromGuide(Landroid/net/Uri;)Z
    invoke-static {p1, p2}, Lcom/guia/paris/MainActivity;->access$100(Lcom/guia/paris/MainActivity;Landroid/net/Uri;)Z

    move-result p1

    return p1
.end method
