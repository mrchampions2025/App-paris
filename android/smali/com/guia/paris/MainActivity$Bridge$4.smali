.class Lcom/guia/paris/MainActivity$Bridge$4;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Ljava/lang/Runnable;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity$Bridge;->takePhoto()V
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

    .line 191
    iput-object p1, p0, Lcom/guia/paris/MainActivity$Bridge$4;->this$1:Lcom/guia/paris/MainActivity$Bridge;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public run()V
    .registers 2

    .line 191
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge$4;->this$1:Lcom/guia/paris/MainActivity$Bridge;

    iget-object v0, v0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # invokes: Lcom/guia/paris/MainActivity;->openCamera()V
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$1100(Lcom/guia/paris/MainActivity;)V

    return-void
.end method
