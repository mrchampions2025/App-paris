.class final Lcom/guia/paris/MainActivity$Bridge;
.super Ljava/lang/Object;
.source "MainActivity.java"


# annotations
.annotation system Ldalvik/annotation/EnclosingClass;
    value = Lcom/guia/paris/MainActivity;
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x12
    name = "Bridge"
.end annotation


# instance fields
.field final synthetic this$0:Lcom/guia/paris/MainActivity;


# direct methods
.method private constructor <init>(Lcom/guia/paris/MainActivity;)V
    .registers 2

    .line 141
    iput-object p1, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method

.method synthetic constructor <init>(Lcom/guia/paris/MainActivity;Lcom/guia/paris/MainActivity$1;)V
    .registers 3

    .line 141
    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity$Bridge;-><init>(Lcom/guia/paris/MainActivity;)V

    return-void
.end method


# virtual methods
.method public cancel(Ljava/lang/String;)V
    .registers 4
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    if-nez p1, :cond_3

    return-void

    .line 171
    :cond_3
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->calls:Ljava/util/Map;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$500(Lcom/guia/paris/MainActivity;)Ljava/util/Map;

    move-result-object v0

    invoke-interface {v0, p1}, Ljava/util/Map;->remove(Ljava/lang/Object;)Ljava/lang/Object;

    move-result-object p1

    check-cast p1, Ljava/net/HttpURLConnection;

    if-eqz p1, :cond_1e

    .line 172
    new-instance v0, Ljava/lang/Thread;

    new-instance v1, Lcom/guia/paris/MainActivity$Bridge$2;

    invoke-direct {v1, p0, p1}, Lcom/guia/paris/MainActivity$Bridge$2;-><init>(Lcom/guia/paris/MainActivity$Bridge;Ljava/net/HttpURLConnection;)V

    invoke-direct {v0, v1}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;)V

    .line 174
    invoke-virtual {v0}, Ljava/lang/Thread;->start()V

    :cond_1e
    return-void
.end method

.method public chat(Ljava/lang/String;Ljava/lang/String;)V
    .registers 12
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 163
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->prefs:Landroid/content/SharedPreferences;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$300(Lcom/guia/paris/MainActivity;)Landroid/content/SharedPreferences;

    move-result-object v0

    const-string v1, "k"

    const-string v2, ""

    invoke-interface {v0, v1, v2}, Landroid/content/SharedPreferences;->getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v7

    .line 164
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->prefs:Landroid/content/SharedPreferences;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$300(Lcom/guia/paris/MainActivity;)Landroid/content/SharedPreferences;

    move-result-object v0

    const-string v1, "w"

    invoke-interface {v0, v1, v2}, Landroid/content/SharedPreferences;->getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v8

    .line 165
    new-instance v0, Ljava/lang/Thread;

    new-instance v1, Lcom/guia/paris/MainActivity$Bridge$1;

    move-object v3, v1

    move-object v4, p0

    move-object v5, p1

    move-object v6, p2

    invoke-direct/range {v3 .. v8}, Lcom/guia/paris/MainActivity$Bridge$1;-><init>(Lcom/guia/paris/MainActivity$Bridge;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V

    const-string p1, "claude-stream"

    invoke-direct {v0, v1, p1}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;Ljava/lang/String;)V

    .line 167
    invoke-virtual {v0}, Ljava/lang/Thread;->start()V

    return-void
.end method

.method public clearKey()V
    .registers 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 151
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->prefs:Landroid/content/SharedPreferences;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$300(Lcom/guia/paris/MainActivity;)Landroid/content/SharedPreferences;

    move-result-object v0

    invoke-interface {v0}, Landroid/content/SharedPreferences;->edit()Landroid/content/SharedPreferences$Editor;

    move-result-object v0

    const-string v1, "k"

    invoke-interface {v0, v1}, Landroid/content/SharedPreferences$Editor;->remove(Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;

    move-result-object v0

    const-string v1, "w"

    invoke-interface {v0, v1}, Landroid/content/SharedPreferences$Editor;->remove(Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;

    move-result-object v0

    invoke-interface {v0}, Landroid/content/SharedPreferences$Editor;->apply()V

    return-void
.end method

.method public getWorkspace()Ljava/lang/String;
    .registers 4
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 155
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->prefs:Landroid/content/SharedPreferences;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$300(Lcom/guia/paris/MainActivity;)Landroid/content/SharedPreferences;

    move-result-object v0

    const-string v1, "w"

    const-string v2, ""

    invoke-interface {v0, v1, v2}, Landroid/content/SharedPreferences;->getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    return-object v0
.end method

.method public hasKey()Z
    .registers 4
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 145
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->prefs:Landroid/content/SharedPreferences;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$300(Lcom/guia/paris/MainActivity;)Landroid/content/SharedPreferences;

    move-result-object v0

    const-string v1, "k"

    const-string v2, ""

    invoke-interface {v0, v1, v2}, Landroid/content/SharedPreferences;->getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {v0}, Ljava/lang/String;->length()I

    move-result v0

    if-lez v0, :cond_16

    const/4 v0, 0x1

    goto :goto_17

    :cond_16
    const/4 v0, 0x0

    :goto_17
    return v0
.end method

.method public listen()V
    .registers 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 179
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    new-instance v1, Lcom/guia/paris/MainActivity$Bridge$3;

    invoke-direct {v1, p0}, Lcom/guia/paris/MainActivity$Bridge$3;-><init>(Lcom/guia/paris/MainActivity$Bridge;)V

    invoke-virtual {v0, v1}, Lcom/guia/paris/MainActivity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method

.method public locate()V
    .registers 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 199
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    new-instance v1, Lcom/guia/paris/MainActivity$Bridge$6;

    invoke-direct {v1, p0}, Lcom/guia/paris/MainActivity$Bridge$6;-><init>(Lcom/guia/paris/MainActivity$Bridge;)V

    invoke-virtual {v0, v1}, Lcom/guia/paris/MainActivity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method

.method public pickPhoto()V
    .registers 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 194
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    new-instance v1, Lcom/guia/paris/MainActivity$Bridge$5;

    invoke-direct {v1, p0}, Lcom/guia/paris/MainActivity$Bridge$5;-><init>(Lcom/guia/paris/MainActivity$Bridge;)V

    invoke-virtual {v0, v1}, Lcom/guia/paris/MainActivity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method

.method public setKey(Ljava/lang/String;)V
    .registers 4
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 148
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->prefs:Landroid/content/SharedPreferences;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$300(Lcom/guia/paris/MainActivity;)Landroid/content/SharedPreferences;

    move-result-object v0

    invoke-interface {v0}, Landroid/content/SharedPreferences;->edit()Landroid/content/SharedPreferences$Editor;

    move-result-object v0

    if-nez p1, :cond_f

    const-string p1, ""

    goto :goto_13

    :cond_f
    invoke-virtual {p1}, Ljava/lang/String;->trim()Ljava/lang/String;

    move-result-object p1

    :goto_13
    const-string v1, "k"

    invoke-interface {v0, v1, p1}, Landroid/content/SharedPreferences$Editor;->putString(Ljava/lang/String;Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;

    move-result-object p1

    invoke-interface {p1}, Landroid/content/SharedPreferences$Editor;->apply()V

    return-void
.end method

.method public setWorkspace(Ljava/lang/String;)V
    .registers 4
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 158
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->prefs:Landroid/content/SharedPreferences;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$300(Lcom/guia/paris/MainActivity;)Landroid/content/SharedPreferences;

    move-result-object v0

    invoke-interface {v0}, Landroid/content/SharedPreferences;->edit()Landroid/content/SharedPreferences$Editor;

    move-result-object v0

    if-nez p1, :cond_f

    const-string p1, ""

    goto :goto_13

    :cond_f
    invoke-virtual {p1}, Ljava/lang/String;->trim()Ljava/lang/String;

    move-result-object p1

    :goto_13
    const-string v1, "w"

    invoke-interface {v0, v1, p1}, Landroid/content/SharedPreferences$Editor;->putString(Ljava/lang/String;Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;

    move-result-object p1

    invoke-interface {p1}, Landroid/content/SharedPreferences$Editor;->apply()V

    return-void
.end method

.method public speak(Ljava/lang/String;Z)V
    .registers 6
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 182
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$700(Lcom/guia/paris/MainActivity;)Landroid/speech/tts/TextToSpeech;

    move-result-object v0

    if-eqz v0, :cond_3a

    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->ttsReady:Z
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$800(Lcom/guia/paris/MainActivity;)Z

    move-result v0

    if-eqz v0, :cond_3a

    if-eqz p1, :cond_3a

    invoke-virtual {p1}, Ljava/lang/String;->length()I

    move-result v0

    if-nez v0, :cond_19

    goto :goto_3a

    .line 183
    :cond_19
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$700(Lcom/guia/paris/MainActivity;)Landroid/speech/tts/TextToSpeech;

    move-result-object v0

    xor-int/lit8 p2, p2, 0x1

    new-instance v1, Ljava/lang/StringBuilder;

    const-string v2, "u"

    invoke-direct {v1, v2}, Ljava/lang/StringBuilder;-><init>(Ljava/lang/String;)V

    iget-object v2, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # ++operator for: Lcom/guia/paris/MainActivity;->utterance:I
    invoke-static {v2}, Lcom/guia/paris/MainActivity;->access$1004(Lcom/guia/paris/MainActivity;)I

    move-result v2

    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(I)Ljava/lang/StringBuilder;

    invoke-virtual {v1}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v1

    const/4 v2, 0x0

    invoke-virtual {v0, p1, p2, v2, v1}, Landroid/speech/tts/TextToSpeech;->speak(Ljava/lang/CharSequence;ILandroid/os/Bundle;Ljava/lang/String;)I

    return-void

    .line 182
    :cond_3a
    :goto_3a
    iget-object p1, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    const-string p2, "window.onSpeakDone&&onSpeakDone()"

    # invokes: Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V
    invoke-static {p1, p2}, Lcom/guia/paris/MainActivity;->access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V

    return-void
.end method

.method public stopSpeak()V
    .registers 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 186
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$700(Lcom/guia/paris/MainActivity;)Landroid/speech/tts/TextToSpeech;

    move-result-object v0

    if-eqz v0, :cond_11

    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    # getter for: Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;
    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$700(Lcom/guia/paris/MainActivity;)Landroid/speech/tts/TextToSpeech;

    move-result-object v0

    invoke-virtual {v0}, Landroid/speech/tts/TextToSpeech;->stop()I

    :cond_11
    return-void
.end method

.method public takePhoto()V
    .registers 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    .line 191
    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    new-instance v1, Lcom/guia/paris/MainActivity$Bridge$4;

    invoke-direct {v1, p0}, Lcom/guia/paris/MainActivity$Bridge$4;-><init>(Lcom/guia/paris/MainActivity$Bridge;)V

    invoke-virtual {v0, v1}, Lcom/guia/paris/MainActivity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method

.method public setLang(Ljava/lang/String;Ljava/lang/String;)V
    .registers 5
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    sput-object p1, Lcom/guia/paris/MainActivity;->sLang:Ljava/lang/String;

    sput-object p2, Lcom/guia/paris/MainActivity;->sPrompt:Ljava/lang/String;

    if-eqz p1, :done

    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$700(Lcom/guia/paris/MainActivity;)Landroid/speech/tts/TextToSpeech;

    move-result-object v0

    if-eqz v0, :done

    invoke-static {p1}, Ljava/util/Locale;->forLanguageTag(Ljava/lang/String;)Ljava/util/Locale;

    move-result-object v1

    invoke-virtual {v0, v1}, Landroid/speech/tts/TextToSpeech;->setLanguage(Ljava/util/Locale;)I

    :done
    return-void
.end method

.method public ttsLang(Ljava/lang/String;)I
    .registers 4
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    invoke-static {v0}, Lcom/guia/paris/MainActivity;->access$700(Lcom/guia/paris/MainActivity;)Landroid/speech/tts/TextToSpeech;

    move-result-object v0

    if-eqz v0, :none

    if-eqz p1, :none

    invoke-static {p1}, Ljava/util/Locale;->forLanguageTag(Ljava/lang/String;)Ljava/util/Locale;

    move-result-object v1

    invoke-virtual {v0, v1}, Landroid/speech/tts/TextToSpeech;->isLanguageAvailable(Ljava/util/Locale;)I

    move-result v0

    return v0

    :none
    const/4 v0, -0x2

    return v0
.end method

.method public pickFiles(Z)V
    .registers 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/guia/paris/MainActivity$Bridge;->this$0:Lcom/guia/paris/MainActivity;

    invoke-static {v0, p1}, Lcom/guia/paris/Files;->pick(Lcom/guia/paris/MainActivity;Z)V

    return-void
.end method
