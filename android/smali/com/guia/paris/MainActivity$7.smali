.class Lcom/guia/paris/MainActivity$7;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Landroid/view/View$OnClickListener;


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

    .line 496
    iput-object p1, p0, Lcom/guia/paris/MainActivity$7;->this$0:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public onClick(Landroid/view/View;)V
    .registers 3

    .line 498
    iget-object p1, p0, Lcom/guia/paris/MainActivity$7;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;
    invoke-static {p1}, Lcom/guia/paris/MainActivity;->access$1700(Lcom/guia/paris/MainActivity;)Landroid/webkit/WebView;

    move-result-object p1

    invoke-virtual {p1}, Landroid/webkit/WebView;->getUrl()Ljava/lang/String;

    move-result-object p1

    if-eqz p1, :cond_1d

    const-string v0, "http"

    .line 499
    invoke-virtual {p1, v0}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z

    move-result v0

    if-eqz v0, :cond_1d

    iget-object v0, p0, Lcom/guia/paris/MainActivity$7;->this$0:Lcom/guia/paris/MainActivity;

    invoke-static {p1}, Landroid/net/Uri;->parse(Ljava/lang/String;)Landroid/net/Uri;

    move-result-object p1

    # invokes: Lcom/guia/paris/MainActivity;->openOutside(Landroid/net/Uri;)V
    invoke-static {v0, p1}, Lcom/guia/paris/MainActivity;->access$1800(Lcom/guia/paris/MainActivity;Landroid/net/Uri;)V

    :cond_1d
    return-void
.end method
