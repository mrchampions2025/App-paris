.class Lcom/guia/paris/MainActivity$Bridge$2;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity$Bridge;->cancel(Ljava/lang/String;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$1:Lcom/guia/paris/MainActivity$Bridge;

.field final synthetic val$c:Ljava/net/HttpURLConnection;


# direct methods
.method constructor <init>(Lcom/guia/paris/MainActivity$Bridge;Ljava/net/HttpURLConnection;)V
    .registers 3
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()V"
        }
    .end annotation

    .line 172
    iput-object p1, p0, Lcom/guia/paris/MainActivity$Bridge$2;->this$1:Lcom/guia/paris/MainActivity$Bridge;

    iput-object p2, p0, Lcom/guia/paris/MainActivity$Bridge$2;->val$c:Ljava/net/HttpURLConnection;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .registers 2

    .line 173
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge$2;->val$c:Ljava/net/HttpURLConnection;

    invoke-virtual {v0}, Ljava/net/HttpURLConnection;->disconnect()V

    return-void
.end method
