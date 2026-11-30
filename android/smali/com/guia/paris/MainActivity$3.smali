.class Lcom/guia/paris/MainActivity$3;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Landroid/speech/tts/TextToSpeech$OnInitListener;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity;->initSpeech()V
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

    .line 265
    iput-object p1, p0, Lcom/guia/paris/MainActivity$3;->this$0:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public onInit(I)V
    .registers 5

    .line 267
    iget-object v0, p0, Lcom/guia/paris/MainActivity$3;->this$0:Lcom/guia/paris/MainActivity;

    if-nez p1, :cond_6

    const/4 p1, 0x1

    goto :goto_7

    :cond_6
    const/4 p1, 0x0

    :goto_7
    # setter for: Lcom/guia/paris/MainActivity;->ttsReady:Z
    invoke-static {v0, p1}, Lcom/guia/paris/MainActivity;->access$802(Lcom/guia/paris/MainActivity;Z)Z

    .line 268
    iget-object p1, p0, Lcom/guia/paris/MainActivity$3;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->ttsReady:Z
    invoke-static {p1}, Lcom/guia/paris/MainActivity;->access$800(Lcom/guia/paris/MainActivity;)Z

    move-result p1

    if-nez p1, :cond_13

    return-void

    .line 269
    :cond_13
    iget-object p1, p0, Lcom/guia/paris/MainActivity$3;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;
    invoke-static {p1}, Lcom/guia/paris/MainActivity;->access$700(Lcom/guia/paris/MainActivity;)Landroid/speech/tts/TextToSpeech;

    move-result-object p1

    new-instance v0, Ljava/util/Locale;

    const-string v1, "es"

    const-string v2, "ES"

    invoke-direct {v0, v1, v2}, Ljava/util/Locale;-><init>(Ljava/lang/String;Ljava/lang/String;)V

    invoke-virtual {p1, v0}, Landroid/speech/tts/TextToSpeech;->setLanguage(Ljava/util/Locale;)I

    .line 270
    iget-object p1, p0, Lcom/guia/paris/MainActivity$3;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;
    invoke-static {p1}, Lcom/guia/paris/MainActivity;->access$700(Lcom/guia/paris/MainActivity;)Landroid/speech/tts/TextToSpeech;

    move-result-object p1

    new-instance v0, Lcom/guia/paris/MainActivity$3$1;

    invoke-direct {v0, p0}, Lcom/guia/paris/MainActivity$3$1;-><init>(Lcom/guia/paris/MainActivity$3;)V

    invoke-virtual {p1, v0}, Landroid/speech/tts/TextToSpeech;->setOnUtteranceProgressListener(Landroid/speech/tts/UtteranceProgressListener;)I

    return-void
.end method
