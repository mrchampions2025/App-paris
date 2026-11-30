.class Lcom/guia/paris/MainActivity$Bridge$1;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity$Bridge;->chat(Ljava/lang/String;Ljava/lang/String;)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$1:Lcom/guia/paris/MainActivity$Bridge;

.field final synthetic val$body:Ljava/lang/String;

.field final synthetic val$id:Ljava/lang/String;

.field final synthetic val$key:Ljava/lang/String;

.field final synthetic val$workspace:Ljava/lang/String;


# direct methods
.method constructor <init>(Lcom/guia/paris/MainActivity$Bridge;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
    .registers 6
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()V"
        }
    .end annotation

    .line 165
    iput-object p1, p0, Lcom/guia/paris/MainActivity$Bridge$1;->this$1:Lcom/guia/paris/MainActivity$Bridge;

    iput-object p2, p0, Lcom/guia/paris/MainActivity$Bridge$1;->val$id:Ljava/lang/String;

    iput-object p3, p0, Lcom/guia/paris/MainActivity$Bridge$1;->val$body:Ljava/lang/String;

    iput-object p4, p0, Lcom/guia/paris/MainActivity$Bridge$1;->val$key:Ljava/lang/String;

    iput-object p5, p0, Lcom/guia/paris/MainActivity$Bridge$1;->val$workspace:Ljava/lang/String;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .registers 6

    .line 166
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge$1;->this$1:Lcom/guia/paris/MainActivity$Bridge;

    iget-object v0, v0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    iget-object v1, p0, Lcom/guia/paris/MainActivity$Bridge$1;->val$id:Ljava/lang/String;

    iget-object v2, p0, Lcom/guia/paris/MainActivity$Bridge$1;->val$body:Ljava/lang/String;

    iget-object v3, p0, Lcom/guia/paris/MainActivity$Bridge$1;->val$key:Ljava/lang/String;

    iget-object v4, p0, Lcom/guia/paris/MainActivity$Bridge$1;->val$workspace:Ljava/lang/String;

    # invokes: Lcom/guia/paris/MainActivity;->stream(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
    invoke-static {v0, v1, v2, v3, v4}, Lcom/guia/paris/MainActivity;->access$400(Lcom/guia/paris/MainActivity;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V

    return-void
.end method
