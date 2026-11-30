.class Lcom/guia/paris/MainActivity$3$1;
.super Landroid/speech/tts/UtteranceProgressListener;
.source "MainActivity.java"


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity$3;->onInit(I)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation


# instance fields
.field final synthetic this$1:Lcom/guia/paris/MainActivity$3;


# direct methods
.method constructor <init>(Lcom/guia/paris/MainActivity$3;)V
    .registers 2

    .line 270
    iput-object p1, p0, Lcom/guia/paris/MainActivity$3$1;->this$1:Lcom/guia/paris/MainActivity$3;

    invoke-direct {p0}, Landroid/speech/tts/UtteranceProgressListener;-><init>()V

    return-void
.end method


# virtual methods
.method public onDone(Ljava/lang/String;)V
    .registers 3

    .line 272
    iget-object p1, p0, Lcom/guia/paris/MainActivity$3$1;->this$1:Lcom/guia/paris/MainActivity$3;

    iget-object p1, p1, Lcom/guia/paris/MainActivity$3;->this$0:Lcom/guia/paris/MainActivity;

    const-string v0, "window.onSpeakDone&&onSpeakDone()"

    # invokes: Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V
    invoke-static {p1, v0}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V

    return-void
.end method

.method public onError(Ljava/lang/String;)V
    .registers 3

    .line 273
    iget-object p1, p0, Lcom/guia/paris/MainActivity$3$1;->this$1:Lcom/guia/paris/MainActivity$3;

    iget-object p1, p1, Lcom/guia/paris/MainActivity$3;->this$0:Lcom/guia/paris/MainActivity;

    const-string v0, "window.onSpeakDone&&onSpeakDone()"

    # invokes: Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V
    invoke-static {p1, v0}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V

    return-void
.end method

.method public onStart(Ljava/lang/String;)V
    .registers 2

    return-void
.end method
