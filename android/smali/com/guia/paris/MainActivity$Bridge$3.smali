.class Lcom/guia/paris/MainActivity$Bridge$3;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity$Bridge;->listen()V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$1:Lcom/guia/paris/MainActivity$Bridge;


# direct methods
.method constructor <init>(Lcom/guia/paris/MainActivity$Bridge;)V
    .registers 2

    .line 179
    iput-object p1, p0, Lcom/guia/paris/MainActivity$Bridge$3;->this$1:Lcom/guia/paris/MainActivity$Bridge;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .registers 2

    .line 179
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge$3;->this$1:Lcom/guia/paris/MainActivity$Bridge;

    iget-object v0, v0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # invokes: Lcom/guia/paris/MainActivity;->startListening()V
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$600(Lcom/guia/paris/MainActivity;)V

    return-void
.end method
