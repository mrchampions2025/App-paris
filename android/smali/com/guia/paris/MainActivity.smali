.class public Lcom/guia/paris/MainActivity;
.super Landroid/app/Activity;
.source "MainActivity.java"


# annotations
.annotation system Ldalvik/annotation/MemberClasses;
    value = {
        Lcom/guia/paris/MainActivity$Bridge;
    }
.end annotation


# static fields
.field private static final API_URL:Ljava/lang/String; = "https://api.anthropic.com/v1/messages"

.field private static final MAX_PHOTO_EDGE:I = 0x620

.field private static final NAVY:I

.field private static final REQ_CAMERA:I = 0x16

.field private static final REQ_GALLERY:I = 0x17

.field private static final REQ_LOCATION:I = 0x7

.field private static final REQ_LOC_CHAT:I = 0x8

.field private static final REQ_VOICE:I = 0x15


# instance fields
.field private browser:Landroid/webkit/WebView;

.field private final calls:Ljava/util/Map;
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "Ljava/util/Map<",
            "Ljava/lang/String;",
            "Ljava/net/HttpURLConnection;",
            ">;"
        }
    .end annotation
.end field

.field private clearHistoryOnLoad:Z

.field private geoCallback:Landroid/webkit/GeolocationPermissions$Callback;

.field private geoOrigin:Ljava/lang/String;

.field private guide:Landroid/webkit/WebView;

.field private panel:Landroid/widget/LinearLayout;

.field private prefs:Landroid/content/SharedPreferences;

.field private progress:Landroid/widget/ProgressBar;

.field private titleView:Landroid/widget/TextView;

.field private tts:Landroid/speech/tts/TextToSpeech;

.field private ttsReady:Z

.field private utterance:I

.field public static sLang:Ljava/lang/String;

.field public static sPrompt:Ljava/lang/String;


# direct methods
.method static constructor <clinit>()V
    .registers 1

    const-string v0, "#0f1b33"

    .line 75
    invoke-static {v0}, Landroid/graphics/Color;->parseColor(Ljava/lang/String;)I

    move-result v0

    sput v0, Lcom/guia/paris/MainActivity;->NAVY:I

    return-void
.end method

.method public constructor <init>()V
    .registers 2

    .line 73
    invoke-direct {p0}, Landroid/app/Activity;-><init>()V

    .line 93
    new-instance v0, Ljava/util/concurrent/ConcurrentHashMap;

    invoke-direct {v0}, Ljava/util/concurrent/ConcurrentHashMap;-><init>()V

    iput-object v0, p0, Lcom/guia/paris/MainActivity;->calls:Ljava/util/Map;

    return-void
.end method

.method static synthetic access$100(Lcom/guia/paris/MainActivity;Landroid/net/Uri;)Z
    .registers 2

    .line 73
    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->routeFromGuide(Landroid/net/Uri;)Z

    move-result p0

    return p0
.end method

.method static synthetic access$1004(Lcom/guia/paris/MainActivity;)I
    .registers 2

    .line 73
    iget v0, p0, Lcom/guia/paris/MainActivity;->utterance:I

    add-int/lit8 v0, v0, 0x1

    iput v0, p0, Lcom/guia/paris/MainActivity;->utterance:I

    return v0
.end method

.method static synthetic access$1100(Lcom/guia/paris/MainActivity;)V
    .registers 1

    .line 73
    invoke-direct {p0}, Lcom/guia/paris/MainActivity;->openCamera()V

    return-void
.end method

.method static synthetic access$1200(Lcom/guia/paris/MainActivity;)V
    .registers 1

    .line 73
    invoke-direct {p0}, Lcom/guia/paris/MainActivity;->openGallery()V

    return-void
.end method

.method static synthetic access$1300(Lcom/guia/paris/MainActivity;)V
    .registers 1

    .line 73
    invoke-direct {p0}, Lcom/guia/paris/MainActivity;->requestLocation()V

    return-void
.end method

.method static synthetic access$1400(Ljava/lang/String;)Ljava/lang/String;
    .registers 1

    .line 73
    invoke-static {p0}, Lcom/guia/paris/MainActivity;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p0

    return-object p0
.end method

.method static synthetic access$1500(Lcom/guia/paris/MainActivity;Landroid/location/Location;)V
    .registers 2

    .line 73
    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->sendLocation(Landroid/location/Location;)V

    return-void
.end method

.method static synthetic access$1600(Lcom/guia/paris/MainActivity;)V
    .registers 1

    .line 73
    invoke-direct {p0}, Lcom/guia/paris/MainActivity;->closeBrowser()V

    return-void
.end method

.method static synthetic access$1700(Lcom/guia/paris/MainActivity;)Landroid/webkit/WebView;
    .registers 1

    .line 73
    iget-object p0, p0, Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;

    return-object p0
.end method

.method static synthetic access$1800(Lcom/guia/paris/MainActivity;Landroid/net/Uri;)V
    .registers 2

    .line 73
    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->openOutside(Landroid/net/Uri;)V

    return-void
.end method

.method static synthetic access$1900(Lcom/guia/paris/MainActivity;Landroid/webkit/WebView;Landroid/net/Uri;)Z
    .registers 3

    .line 73
    invoke-direct {p0, p1, p2}, Lcom/guia/paris/MainActivity;->routeFromBrowser(Landroid/webkit/WebView;Landroid/net/Uri;)Z

    move-result p0

    return p0
.end method

.method static synthetic access$200(Lcom/guia/paris/MainActivity;)Landroid/webkit/WebView;
    .registers 1

    .line 73
    iget-object p0, p0, Lcom/guia/paris/MainActivity;->guide:Landroid/webkit/WebView;

    return-object p0
.end method

.method static synthetic access$2000(Lcom/guia/paris/MainActivity;)Z
    .registers 1

    .line 73
    iget-boolean p0, p0, Lcom/guia/paris/MainActivity;->clearHistoryOnLoad:Z

    return p0
.end method

.method static synthetic access$2002(Lcom/guia/paris/MainActivity;Z)Z
    .registers 2

    .line 73
    iput-boolean p1, p0, Lcom/guia/paris/MainActivity;->clearHistoryOnLoad:Z

    return p1
.end method

.method static synthetic access$2100(Lcom/guia/paris/MainActivity;)Landroid/widget/ProgressBar;
    .registers 1

    .line 73
    iget-object p0, p0, Lcom/guia/paris/MainActivity;->progress:Landroid/widget/ProgressBar;

    return-object p0
.end method

.method static synthetic access$2200(Lcom/guia/paris/MainActivity;)Landroid/widget/TextView;
    .registers 1

    .line 73
    iget-object p0, p0, Lcom/guia/paris/MainActivity;->titleView:Landroid/widget/TextView;

    return-object p0
.end method

.method static synthetic access$2302(Lcom/guia/paris/MainActivity;Ljava/lang/String;)Ljava/lang/String;
    .registers 2

    .line 73
    iput-object p1, p0, Lcom/guia/paris/MainActivity;->geoOrigin:Ljava/lang/String;

    return-object p1
.end method

.method static synthetic access$2402(Lcom/guia/paris/MainActivity;Landroid/webkit/GeolocationPermissions$Callback;)Landroid/webkit/GeolocationPermissions$Callback;
    .registers 2

    .line 73
    iput-object p1, p0, Lcom/guia/paris/MainActivity;->geoCallback:Landroid/webkit/GeolocationPermissions$Callback;

    return-object p1
.end method

.method static synthetic access$2500(Lcom/guia/paris/MainActivity;)Landroid/widget/LinearLayout;
    .registers 1

    .line 73
    iget-object p0, p0, Lcom/guia/paris/MainActivity;->panel:Landroid/widget/LinearLayout;

    return-object p0
.end method

.method static synthetic access$300(Lcom/guia/paris/MainActivity;)Landroid/content/SharedPreferences;
    .registers 1

    .line 73
    iget-object p0, p0, Lcom/guia/paris/MainActivity;->prefs:Landroid/content/SharedPreferences;

    return-object p0
.end method

.method static synthetic access$400(Lcom/guia/paris/MainActivity;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
    .registers 5

    .line 73
    invoke-direct {p0, p1, p2, p3, p4}, Lcom/guia/paris/MainActivity;->stream(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V

    return-void
.end method

.method static synthetic access$500(Lcom/guia/paris/MainActivity;)Ljava/util/Map;
    .registers 1

    .line 73
    iget-object p0, p0, Lcom/guia/paris/MainActivity;->calls:Ljava/util/Map;

    return-object p0
.end method

.method static synthetic access$600(Lcom/guia/paris/MainActivity;)V
    .registers 1

    .line 73
    invoke-direct {p0}, Lcom/guia/paris/MainActivity;->startListening()V

    return-void
.end method

.method static synthetic access$700(Lcom/guia/paris/MainActivity;)Landroid/speech/tts/TextToSpeech;
    .registers 1

    .line 73
    iget-object p0, p0, Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;

    return-object p0
.end method

.method static synthetic access$800(Lcom/guia/paris/MainActivity;)Z
    .registers 1

    .line 73
    iget-boolean p0, p0, Lcom/guia/paris/MainActivity;->ttsReady:Z

    return p0
.end method

.method static synthetic access$802(Lcom/guia/paris/MainActivity;Z)Z
    .registers 2

    .line 73
    iput-boolean p1, p0, Lcom/guia/paris/MainActivity;->ttsReady:Z

    return p1
.end method

.method static synthetic access$900(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V
    .registers 2

    .line 73
    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V

    return-void
.end method

.method private barButton(Ljava/lang/String;Ljava/lang/String;)Landroid/widget/TextView;
    .registers 6

    .line 456
    new-instance v0, Landroid/widget/TextView;

    invoke-direct {v0, p0}, Landroid/widget/TextView;-><init>(Landroid/content/Context;)V

    .line 457
    invoke-virtual {v0, p1}, Landroid/widget/TextView;->setText(Ljava/lang/CharSequence;)V

    .line 458
    invoke-virtual {v0, p2}, Landroid/widget/TextView;->setContentDescription(Ljava/lang/CharSequence;)V

    const/4 p1, -0x1

    .line 459
    invoke-virtual {v0, p1}, Landroid/widget/TextView;->setTextColor(I)V

    const/4 p1, 0x2

    const/high16 p2, 0x41700000    # 15.0f

    .line 460
    invoke-virtual {v0, p1, p2}, Landroid/widget/TextView;->setTextSize(IF)V

    .line 461
    sget-object p1, Landroid/graphics/Typeface;->DEFAULT_BOLD:Landroid/graphics/Typeface;

    invoke-virtual {v0, p1}, Landroid/widget/TextView;->setTypeface(Landroid/graphics/Typeface;)V

    const/16 p1, 0x11

    .line 462
    invoke-virtual {v0, p1}, Landroid/widget/TextView;->setGravity(I)V

    const/16 p1, 0xe

    .line 463
    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->dp(I)I

    move-result p2

    const/4 v1, 0x0

    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->dp(I)I

    move-result p1

    invoke-virtual {v0, p2, v1, p1, v1}, Landroid/widget/TextView;->setPadding(IIII)V

    const/16 p1, 0x34

    .line 464
    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->dp(I)I

    move-result p1

    invoke-virtual {v0, p1}, Landroid/widget/TextView;->setMinWidth(I)V

    const/4 p1, 0x1

    .line 465
    invoke-virtual {v0, p1}, Landroid/widget/TextView;->setClickable(Z)V

    .line 466
    new-instance p2, Landroid/util/TypedValue;

    invoke-direct {p2}, Landroid/util/TypedValue;-><init>()V

    .line 467
    invoke-virtual {p0}, Lcom/guia/paris/MainActivity;->getTheme()Landroid/content/res/Resources$Theme;

    move-result-object v1

    const v2, 0x101030e

    invoke-virtual {v1, v2, p2, p1}, Landroid/content/res/Resources$Theme;->resolveAttribute(ILandroid/util/TypedValue;Z)Z

    move-result p1

    if-eqz p1, :cond_51

    .line 468
    iget p1, p2, Landroid/util/TypedValue;->resourceId:I

    invoke-virtual {v0, p1}, Landroid/widget/TextView;->setBackgroundResource(I)V

    :cond_51
    return-object v0
.end method

.method private buildBrowserPanel()Landroid/widget/LinearLayout;
    .registers 13

    .line 474
    new-instance v0, Landroid/widget/LinearLayout;

    invoke-direct {v0, p0}, Landroid/widget/LinearLayout;-><init>(Landroid/content/Context;)V

    const/4 v1, 0x1

    .line 475
    invoke-virtual {v0, v1}, Landroid/widget/LinearLayout;->setOrientation(I)V

    const/4 v2, -0x1

    .line 476
    invoke-virtual {v0, v2}, Landroid/widget/LinearLayout;->setBackgroundColor(I)V

    .line 478
    new-instance v3, Landroid/widget/LinearLayout;

    invoke-direct {v3, p0}, Landroid/widget/LinearLayout;-><init>(Landroid/content/Context;)V

    const/4 v4, 0x0

    .line 479
    invoke-virtual {v3, v4}, Landroid/widget/LinearLayout;->setOrientation(I)V

    const/16 v5, 0x10

    .line 480
    invoke-virtual {v3, v5}, Landroid/widget/LinearLayout;->setGravity(I)V

    .line 481
    sget v5, Lcom/guia/paris/MainActivity;->NAVY:I

    invoke-virtual {v3, v5}, Landroid/widget/LinearLayout;->setBackgroundColor(I)V

    const-string v6, "\u00e2\u20ac\u00b9 Gu\u00c3\u00ada"

    const-string v7, "Volver a la gu\u00c3\u00ada"

    .line 483
    invoke-direct {p0, v6, v7}, Lcom/guia/paris/MainActivity;->barButton(Ljava/lang/String;Ljava/lang/String;)Landroid/widget/TextView;

    move-result-object v6

    .line 484
    new-instance v7, Lcom/guia/paris/MainActivity$6;

    invoke-direct {v7, p0}, Lcom/guia/paris/MainActivity$6;-><init>(Lcom/guia/paris/MainActivity;)V

    invoke-virtual {v6, v7}, Landroid/widget/TextView;->setOnClickListener(Landroid/view/View$OnClickListener;)V

    .line 488
    new-instance v7, Landroid/widget/TextView;

    invoke-direct {v7, p0}, Landroid/widget/TextView;-><init>(Landroid/content/Context;)V

    iput-object v7, p0, Lcom/guia/paris/MainActivity;->titleView:Landroid/widget/TextView;

    .line 489
    invoke-virtual {v7, v2}, Landroid/widget/TextView;->setTextColor(I)V

    .line 490
    iget-object v7, p0, Lcom/guia/paris/MainActivity;->titleView:Landroid/widget/TextView;

    const/4 v8, 0x2

    const/high16 v9, 0x41600000    # 14.0f

    invoke-virtual {v7, v8, v9}, Landroid/widget/TextView;->setTextSize(IF)V

    .line 491
    iget-object v7, p0, Lcom/guia/paris/MainActivity;->titleView:Landroid/widget/TextView;

    invoke-virtual {v7, v1}, Landroid/widget/TextView;->setSingleLine(Z)V

    .line 492
    iget-object v7, p0, Lcom/guia/paris/MainActivity;->titleView:Landroid/widget/TextView;

    sget-object v8, Landroid/text/TextUtils$TruncateAt;->END:Landroid/text/TextUtils$TruncateAt;

    invoke-virtual {v7, v8}, Landroid/widget/TextView;->setEllipsize(Landroid/text/TextUtils$TruncateAt;)V

    .line 493
    iget-object v7, p0, Lcom/guia/paris/MainActivity;->titleView:Landroid/widget/TextView;

    const/16 v8, 0x11

    invoke-virtual {v7, v8}, Landroid/widget/TextView;->setGravity(I)V

    const-string v7, "Abrir fuera \u00e2\u2020\u2014"

    const-string v8, "Abrir en Google Maps o en el navegador"

    .line 495
    invoke-direct {p0, v7, v8}, Lcom/guia/paris/MainActivity;->barButton(Ljava/lang/String;Ljava/lang/String;)Landroid/widget/TextView;

    move-result-object v7

    .line 496
    new-instance v8, Lcom/guia/paris/MainActivity$7;

    invoke-direct {v8, p0}, Lcom/guia/paris/MainActivity$7;-><init>(Lcom/guia/paris/MainActivity;)V

    invoke-virtual {v7, v8}, Landroid/widget/TextView;->setOnClickListener(Landroid/view/View$OnClickListener;)V

    .line 503
    new-instance v8, Landroid/widget/LinearLayout$LayoutParams;

    const/16 v9, 0x36

    invoke-direct {p0, v9}, Lcom/guia/paris/MainActivity;->dp(I)I

    move-result v10

    const/4 v11, -0x2

    invoke-direct {v8, v11, v10}, Landroid/widget/LinearLayout$LayoutParams;-><init>(II)V

    invoke-virtual {v3, v6, v8}, Landroid/widget/LinearLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V

    .line 504
    iget-object v6, p0, Lcom/guia/paris/MainActivity;->titleView:Landroid/widget/TextView;

    new-instance v8, Landroid/widget/LinearLayout$LayoutParams;

    const/high16 v10, 0x3f800000    # 1.0f

    invoke-direct {v8, v4, v11, v10}, Landroid/widget/LinearLayout$LayoutParams;-><init>(IIF)V

    invoke-virtual {v3, v6, v8}, Landroid/widget/LinearLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V

    .line 505
    new-instance v6, Landroid/widget/LinearLayout$LayoutParams;

    invoke-direct {p0, v9}, Lcom/guia/paris/MainActivity;->dp(I)I

    move-result v8

    invoke-direct {v6, v11, v8}, Landroid/widget/LinearLayout$LayoutParams;-><init>(II)V

    invoke-virtual {v3, v7, v6}, Landroid/widget/LinearLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V

    .line 507
    new-instance v6, Landroid/widget/ProgressBar;

    const/4 v7, 0x0

    const v8, 0x1010078

    invoke-direct {v6, p0, v7, v8}, Landroid/widget/ProgressBar;-><init>(Landroid/content/Context;Landroid/util/AttributeSet;I)V

    iput-object v6, p0, Lcom/guia/paris/MainActivity;->progress:Landroid/widget/ProgressBar;

    const/16 v7, 0x64

    .line 508
    invoke-virtual {v6, v7}, Landroid/widget/ProgressBar;->setMax(I)V

    .line 509
    iget-object v6, p0, Lcom/guia/paris/MainActivity;->progress:Landroid/widget/ProgressBar;

    new-instance v7, Landroid/graphics/drawable/ClipDrawable;

    new-instance v8, Landroid/graphics/drawable/ColorDrawable;

    const-string v9, "#d81e3f"

    .line 510
    invoke-static {v9}, Landroid/graphics/Color;->parseColor(Ljava/lang/String;)I

    move-result v9

    invoke-direct {v8, v9}, Landroid/graphics/drawable/ColorDrawable;-><init>(I)V

    const v9, 0x800003

    invoke-direct {v7, v8, v9, v1}, Landroid/graphics/drawable/ClipDrawable;-><init>(Landroid/graphics/drawable/Drawable;II)V

    .line 509
    invoke-virtual {v6, v7}, Landroid/widget/ProgressBar;->setProgressDrawable(Landroid/graphics/drawable/Drawable;)V

    .line 511
    iget-object v1, p0, Lcom/guia/paris/MainActivity;->progress:Landroid/widget/ProgressBar;

    invoke-virtual {v1, v5}, Landroid/widget/ProgressBar;->setBackgroundColor(I)V

    .line 513
    new-instance v1, Landroid/webkit/WebView;

    invoke-direct {v1, p0}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V

    iput-object v1, p0, Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;

    .line 514
    invoke-direct {p0, v1}, Lcom/guia/paris/MainActivity;->setup(Landroid/webkit/WebView;)V

    .line 515
    iget-object v1, p0, Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;

    new-instance v5, Lcom/guia/paris/MainActivity$8;

    invoke-direct {v5, p0}, Lcom/guia/paris/MainActivity$8;-><init>(Lcom/guia/paris/MainActivity;)V

    invoke-virtual {v1, v5}, Landroid/webkit/WebView;->setWebViewClient(Landroid/webkit/WebViewClient;)V

    .line 528
    iget-object v1, p0, Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;

    new-instance v5, Lcom/guia/paris/MainActivity$9;

    invoke-direct {v5, p0}, Lcom/guia/paris/MainActivity$9;-><init>(Lcom/guia/paris/MainActivity;)V

    invoke-virtual {v1, v5}, Landroid/webkit/WebView;->setWebChromeClient(Landroid/webkit/WebChromeClient;)V

    .line 551
    new-instance v1, Landroid/widget/LinearLayout$LayoutParams;

    invoke-direct {v1, v2, v11}, Landroid/widget/LinearLayout$LayoutParams;-><init>(II)V

    invoke-virtual {v0, v3, v1}, Landroid/widget/LinearLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V

    .line 552
    iget-object v1, p0, Lcom/guia/paris/MainActivity;->progress:Landroid/widget/ProgressBar;

    new-instance v3, Landroid/widget/LinearLayout$LayoutParams;

    const/4 v5, 0x3

    invoke-direct {p0, v5}, Lcom/guia/paris/MainActivity;->dp(I)I

    move-result v5

    invoke-direct {v3, v2, v5}, Landroid/widget/LinearLayout$LayoutParams;-><init>(II)V

    invoke-virtual {v0, v1, v3}, Landroid/widget/LinearLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V

    .line 553
    iget-object v1, p0, Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;

    new-instance v3, Landroid/widget/LinearLayout$LayoutParams;

    invoke-direct {v3, v2, v4, v10}, Landroid/widget/LinearLayout$LayoutParams;-><init>(IIF)V

    invoke-virtual {v0, v1, v3}, Landroid/widget/LinearLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V

    return-object v0
.end method

.method private closeBrowser()V
    .registers 4

    .line 614
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->panel:Landroid/widget/LinearLayout;

    invoke-virtual {v0}, Landroid/widget/LinearLayout;->animate()Landroid/view/ViewPropertyAnimator;

    move-result-object v0

    const/4 v1, 0x0

    invoke-virtual {v0, v1}, Landroid/view/ViewPropertyAnimator;->alpha(F)Landroid/view/ViewPropertyAnimator;

    move-result-object v0

    const/16 v1, 0x28

    invoke-direct {p0, v1}, Lcom/guia/paris/MainActivity;->dp(I)I

    move-result v1

    int-to-float v1, v1

    invoke-virtual {v0, v1}, Landroid/view/ViewPropertyAnimator;->translationY(F)Landroid/view/ViewPropertyAnimator;

    move-result-object v0

    const-wide/16 v1, 0xa0

    invoke-virtual {v0, v1, v2}, Landroid/view/ViewPropertyAnimator;->setDuration(J)Landroid/view/ViewPropertyAnimator;

    move-result-object v0

    new-instance v1, Lcom/guia/paris/MainActivity$10;

    invoke-direct {v1, p0}, Lcom/guia/paris/MainActivity$10;-><init>(Lcom/guia/paris/MainActivity;)V

    invoke-virtual {v0, v1}, Landroid/view/ViewPropertyAnimator;->withEndAction(Ljava/lang/Runnable;)Landroid/view/ViewPropertyAnimator;

    move-result-object v0

    .line 620
    invoke-virtual {v0}, Landroid/view/ViewPropertyAnimator;->start()V

    return-void
.end method

.method private deliverPhoto(Landroid/net/Uri;)V
    .registers 4

    .line 325
    new-instance v0, Ljava/lang/Thread;

    new-instance v1, Lcom/guia/paris/MainActivity$4;

    invoke-direct {v1, p0, p1}, Lcom/guia/paris/MainActivity$4;-><init>(Lcom/guia/paris/MainActivity;Landroid/net/Uri;)V

    const-string p1, "photo"

    invoke-direct {v0, v1, p1}, Ljava/lang/Thread;-><init>(Ljava/lang/Runnable;Ljava/lang/String;)V

    .line 367
    invoke-virtual {v0}, Ljava/lang/Thread;->start()V

    return-void
.end method

.method private dp(I)I
    .registers 4

    int-to-float p1, p1

    .line 443
    invoke-virtual {p0}, Lcom/guia/paris/MainActivity;->getResources()Landroid/content/res/Resources;

    move-result-object v0

    invoke-virtual {v0}, Landroid/content/res/Resources;->getDisplayMetrics()Landroid/util/DisplayMetrics;

    move-result-object v0

    const/4 v1, 0x1

    invoke-static {v1, p1, v0}, Landroid/util/TypedValue;->applyDimension(IFLandroid/util/DisplayMetrics;)F

    move-result p1

    float-to-int p1, p1

    return p1
.end method

.method private initSpeech()V
    .registers 4

    .line 265
    :try_start_0
    new-instance v0, Landroid/speech/tts/TextToSpeech;

    invoke-virtual {p0}, Lcom/guia/paris/MainActivity;->getApplicationContext()Landroid/content/Context;

    move-result-object v1

    new-instance v2, Lcom/guia/paris/MainActivity$3;

    invoke-direct {v2, p0}, Lcom/guia/paris/MainActivity$3;-><init>(Lcom/guia/paris/MainActivity;)V

    invoke-direct {v0, v1, v2}, Landroid/speech/tts/TextToSpeech;-><init>(Landroid/content/Context;Landroid/speech/tts/TextToSpeech$OnInitListener;)V

    iput-object v0, p0, Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;
    :try_end_10
    .catch Ljava/lang/Exception; {:try_start_0 .. :try_end_10} :catch_11

    goto :goto_14

    :catch_11
    const/4 v0, 0x0

    .line 278
    iput-object v0, p0, Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;

    :goto_14
    return-void
.end method

.method private static isGoogleMaps(Landroid/net/Uri;)Z
    .registers 4

    .line 595
    invoke-virtual {p0}, Landroid/net/Uri;->getHost()Ljava/lang/String;

    move-result-object v0

    const-string v1, ""

    if-nez v0, :cond_a

    move-object v0, v1

    goto :goto_e

    :cond_a
    invoke-virtual {p0}, Landroid/net/Uri;->getHost()Ljava/lang/String;

    move-result-object v0

    .line 596
    :goto_e
    invoke-virtual {p0}, Landroid/net/Uri;->getPath()Ljava/lang/String;

    move-result-object v2

    if-nez v2, :cond_15

    goto :goto_19

    :cond_15
    invoke-virtual {p0}, Landroid/net/Uri;->getPath()Ljava/lang/String;

    move-result-object v1

    :goto_19
    const-string p0, "google."

    .line 597
    invoke-virtual {v0, p0}, Ljava/lang/String;->contains(Ljava/lang/CharSequence;)Z

    move-result p0

    if-eqz p0, :cond_29

    const-string p0, "/maps"

    invoke-virtual {v1, p0}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z

    move-result p0

    if-nez p0, :cond_3c

    :cond_29
    const-string p0, "maps.google."

    invoke-virtual {v0, p0}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z

    move-result p0

    if-nez p0, :cond_3c

    const-string p0, "maps.app.goo.gl"

    .line 598
    invoke-virtual {v0, p0}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result p0

    if-eqz p0, :cond_3a

    goto :goto_3c

    :cond_3a
    const/4 p0, 0x0

    goto :goto_3d

    :cond_3c
    :goto_3c
    const/4 p0, 0x1

    :goto_3d
    return p0
.end method

.method private js(Ljava/lang/String;)V
    .registers 3

    .line 132
    new-instance v0, Lcom/guia/paris/MainActivity$2;

    invoke-direct {v0, p0, p1}, Lcom/guia/paris/MainActivity$2;-><init>(Lcom/guia/paris/MainActivity;Ljava/lang/String;)V

    invoke-virtual {p0, v0}, Lcom/guia/paris/MainActivity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method

.method private static match()Landroid/widget/FrameLayout$LayoutParams;
    .registers 2

    .line 439
    new-instance v0, Landroid/widget/FrameLayout$LayoutParams;

    const/4 v1, -0x1

    invoke-direct {v0, v1, v1}, Landroid/widget/FrameLayout$LayoutParams;-><init>(II)V

    return-object v0
.end method

.method private openBrowser(Ljava/lang/String;)V
    .registers 4

    .line 602
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->titleView:Landroid/widget/TextView;

    const-string v1, "Cargando\u00e2\u20ac\u00a6"

    invoke-virtual {v0, v1}, Landroid/widget/TextView;->setText(Ljava/lang/CharSequence;)V

    .line 603
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->progress:Landroid/widget/ProgressBar;

    const/4 v1, 0x5

    invoke-virtual {v0, v1}, Landroid/widget/ProgressBar;->setProgress(I)V

    .line 604
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->progress:Landroid/widget/ProgressBar;

    const/4 v1, 0x0

    invoke-virtual {v0, v1}, Landroid/widget/ProgressBar;->setVisibility(I)V

    const/4 v0, 0x1

    .line 605
    iput-boolean v0, p0, Lcom/guia/paris/MainActivity;->clearHistoryOnLoad:Z

    .line 606
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;

    invoke-virtual {v0, p1}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V

    .line 607
    iget-object p1, p0, Lcom/guia/paris/MainActivity;->panel:Landroid/widget/LinearLayout;

    invoke-virtual {p1, v1}, Landroid/widget/LinearLayout;->setVisibility(I)V

    .line 608
    iget-object p1, p0, Lcom/guia/paris/MainActivity;->panel:Landroid/widget/LinearLayout;

    const/4 v0, 0x0

    invoke-virtual {p1, v0}, Landroid/widget/LinearLayout;->setAlpha(F)V

    .line 609
    iget-object p1, p0, Lcom/guia/paris/MainActivity;->panel:Landroid/widget/LinearLayout;

    const/16 v1, 0x28

    invoke-direct {p0, v1}, Lcom/guia/paris/MainActivity;->dp(I)I

    move-result v1

    int-to-float v1, v1

    invoke-virtual {p1, v1}, Landroid/widget/LinearLayout;->setTranslationY(F)V

    .line 610
    iget-object p1, p0, Lcom/guia/paris/MainActivity;->panel:Landroid/widget/LinearLayout;

    invoke-virtual {p1}, Landroid/widget/LinearLayout;->animate()Landroid/view/ViewPropertyAnimator;

    move-result-object p1

    const/high16 v1, 0x3f800000    # 1.0f

    invoke-virtual {p1, v1}, Landroid/view/ViewPropertyAnimator;->alpha(F)Landroid/view/ViewPropertyAnimator;

    move-result-object p1

    invoke-virtual {p1, v0}, Landroid/view/ViewPropertyAnimator;->translationY(F)Landroid/view/ViewPropertyAnimator;

    move-result-object p1

    const-wide/16 v0, 0xc8

    invoke-virtual {p1, v0, v1}, Landroid/view/ViewPropertyAnimator;->setDuration(J)Landroid/view/ViewPropertyAnimator;

    move-result-object p1

    invoke-virtual {p1}, Landroid/view/ViewPropertyAnimator;->start()V

    return-void
.end method

.method private openCamera()V
    .registers 4

    .line 299
    invoke-static {p0}, Lcom/guia/paris/PhotoProvider;->file(Landroid/content/Context;)Ljava/io/File;

    move-result-object v0

    .line 300
    invoke-virtual {v0}, Ljava/io/File;->exists()Z

    move-result v1

    if-eqz v1, :cond_d

    invoke-virtual {v0}, Ljava/io/File;->delete()Z

    .line 301
    :cond_d
    new-instance v0, Landroid/content/Intent;

    const-string v1, "android.media.action.IMAGE_CAPTURE"

    invoke-direct {v0, v1}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    const-string v1, "output"

    .line 302
    sget-object v2, Lcom/guia/paris/PhotoProvider;->URI:Landroid/net/Uri;

    invoke-virtual {v0, v1, v2}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Landroid/os/Parcelable;)Landroid/content/Intent;

    const-string v1, "foto"

    .line 303
    sget-object v2, Lcom/guia/paris/PhotoProvider;->URI:Landroid/net/Uri;

    invoke-static {v1, v2}, Landroid/content/ClipData;->newRawUri(Ljava/lang/CharSequence;Landroid/net/Uri;)Landroid/content/ClipData;

    move-result-object v1

    invoke-virtual {v0, v1}, Landroid/content/Intent;->setClipData(Landroid/content/ClipData;)V

    const/4 v1, 0x3

    .line 304
    invoke-virtual {v0, v1}, Landroid/content/Intent;->addFlags(I)Landroid/content/Intent;

    const/16 v1, 0x16

    .line 306
    :try_start_2c
    invoke-virtual {p0, v0, v1}, Lcom/guia/paris/MainActivity;->startActivityForResult(Landroid/content/Intent;I)V
    :try_end_2f
    .catch Ljava/lang/Exception; {:try_start_2c .. :try_end_2f} :catch_30

    goto :goto_3a

    :catch_30
    const-string v0, "No se pudo abrir la c\u00c3\u00a1mara"

    const/4 v1, 0x1

    .line 308
    invoke-static {p0, v0, v1}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;

    move-result-object v0

    invoke-virtual {v0}, Landroid/widget/Toast;->show()V

    :goto_3a
    return-void
.end method

.method private openGallery()V
    .registers 3

    .line 313
    new-instance v0, Landroid/content/Intent;

    const-string v1, "android.intent.action.GET_CONTENT"

    invoke-direct {v0, v1}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    const-string v1, "image/*"

    .line 314
    invoke-virtual {v0, v1}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;

    const-string v1, "android.intent.category.OPENABLE"

    .line 315
    invoke-virtual {v0, v1}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;

    :try_start_11
    const-string v1, "Elige una foto"

    .line 317
    invoke-static {v0, v1}, Landroid/content/Intent;->createChooser(Landroid/content/Intent;Ljava/lang/CharSequence;)Landroid/content/Intent;

    move-result-object v0

    const/16 v1, 0x17

    invoke-virtual {p0, v0, v1}, Lcom/guia/paris/MainActivity;->startActivityForResult(Landroid/content/Intent;I)V
    :try_end_1c
    .catch Ljava/lang/Exception; {:try_start_11 .. :try_end_1c} :catch_1d

    goto :goto_27

    :catch_1d
    const-string v0, "No se pudo abrir la galer\u00c3\u00ada"

    const/4 v1, 0x1

    .line 319
    invoke-static {p0, v0, v1}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;

    move-result-object v0

    invoke-virtual {v0}, Landroid/widget/Toast;->show()V

    :goto_27
    return-void
.end method

.method private openOutside(Landroid/net/Uri;)V
    .registers 5

    .line 624
    invoke-virtual {p1}, Landroid/net/Uri;->getScheme()Ljava/lang/String;

    move-result-object v0

    if-nez v0, :cond_9

    const-string v0, ""

    goto :goto_d

    :cond_9
    invoke-virtual {p1}, Landroid/net/Uri;->getScheme()Ljava/lang/String;

    move-result-object v0

    .line 625
    :goto_d
    new-instance v1, Landroid/content/Intent;

    const-string v2, "tel"

    invoke-virtual {v0, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v2

    if-eqz v2, :cond_1a

    const-string v2, "android.intent.action.DIAL"

    goto :goto_1c

    :cond_1a
    const-string v2, "android.intent.action.VIEW"

    :goto_1c
    invoke-direct {v1, v2, p1}, Landroid/content/Intent;-><init>(Ljava/lang/String;Landroid/net/Uri;)V

    .line 627
    :try_start_1f
    invoke-virtual {p0, v1}, Lcom/guia/paris/MainActivity;->startActivity(Landroid/content/Intent;)V
    :try_end_22
    .catch Landroid/content/ActivityNotFoundException; {:try_start_1f .. :try_end_22} :catch_23

    goto :goto_3d

    :catch_23
    const-string v1, "http"

    .line 629
    invoke-virtual {v0, v1}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z

    move-result v0

    if-eqz v0, :cond_33

    .line 630
    invoke-virtual {p1}, Landroid/net/Uri;->toString()Ljava/lang/String;

    move-result-object p1

    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->openBrowser(Ljava/lang/String;)V

    goto :goto_3d

    :cond_33
    const-string p1, "No hay ninguna app para abrir este enlace"

    const/4 v0, 0x0

    .line 632
    invoke-static {p0, p1, v0}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;

    move-result-object p1

    invoke-virtual {p1}, Landroid/widget/Toast;->show()V

    :goto_3d
    return-void
.end method

.method private static q(Ljava/lang/String;)Ljava/lang/String;
    .registers 1

    if-nez p0, :cond_4

    const-string p0, ""

    .line 138
    :cond_4
    invoke-static {p0}, Lorg/json/JSONObject;->quote(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p0

    return-object p0
.end method

.method private static readAll(Ljava/io/InputStream;)Ljava/lang/String;
    .registers 6

    const-string v0, ""

    if-nez p0, :cond_5

    return-object v0

    .line 250
    :cond_5
    :try_start_5
    new-instance v1, Ljava/io/ByteArrayOutputStream;

    invoke-direct {v1}, Ljava/io/ByteArrayOutputStream;-><init>()V

    const/16 v2, 0x1000

    new-array v2, v2, [B

    .line 253
    :goto_e
    invoke-virtual {p0, v2}, Ljava/io/InputStream;->read([B)I

    move-result v3

    if-lez v3, :cond_19

    const/4 v4, 0x0

    invoke-virtual {v1, v2, v4, v3}, Ljava/io/ByteArrayOutputStream;->write([BII)V

    goto :goto_e

    .line 254
    :cond_19
    invoke-virtual {p0}, Ljava/io/InputStream;->close()V

    const-string p0, "UTF-8"

    .line 255
    invoke-virtual {v1, p0}, Ljava/io/ByteArrayOutputStream;->toString(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p0
    :try_end_22
    .catch Ljava/lang/Exception; {:try_start_5 .. :try_end_22} :catch_23

    return-object p0

    :catch_23
    return-object v0
.end method

.method private requestLocation()V
    .registers 10

    const-string v0, "android.permission.ACCESS_FINE_LOCATION"

    .line 373
    invoke-virtual {p0, v0}, Lcom/guia/paris/MainActivity;->checkSelfPermission(Ljava/lang/String;)I

    move-result v1

    if-eqz v1, :cond_1a

    const-string v1, "android.permission.ACCESS_COARSE_LOCATION"

    .line 374
    invoke-virtual {p0, v1}, Lcom/guia/paris/MainActivity;->checkSelfPermission(Ljava/lang/String;)I

    move-result v2

    if-eqz v2, :cond_1a

    .line 375
    filled-new-array {v0, v1}, [Ljava/lang/String;

    move-result-object v0

    const/16 v1, 0x8

    invoke-virtual {p0, v0, v1}, Lcom/guia/paris/MainActivity;->requestPermissions([Ljava/lang/String;I)V

    return-void

    :cond_1a
    :try_start_1a
    const-string v0, "location"

    .line 380
    invoke-virtual {p0, v0}, Lcom/guia/paris/MainActivity;->getSystemService(Ljava/lang/String;)Ljava/lang/Object;

    move-result-object v0

    check-cast v0, Landroid/location/LocationManager;

    const/4 v1, 0x1

    .line 382
    invoke-virtual {v0, v1}, Landroid/location/LocationManager;->getProviders(Z)Ljava/util/List;

    move-result-object v2

    invoke-interface {v2}, Ljava/util/List;->iterator()Ljava/util/Iterator;

    move-result-object v2

    const/4 v3, 0x0

    :cond_2c
    :goto_2c
    invoke-interface {v2}, Ljava/util/Iterator;->hasNext()Z

    move-result v4

    if-eqz v4, :cond_4e

    invoke-interface {v2}, Ljava/util/Iterator;->next()Ljava/lang/Object;

    move-result-object v4

    check-cast v4, Ljava/lang/String;

    .line 383
    invoke-virtual {v0, v4}, Landroid/location/LocationManager;->getLastKnownLocation(Ljava/lang/String;)Landroid/location/Location;

    move-result-object v4

    if-eqz v4, :cond_2c

    if-eqz v3, :cond_4c

    .line 384
    invoke-virtual {v4}, Landroid/location/Location;->getTime()J

    move-result-wide v5

    invoke-virtual {v3}, Landroid/location/Location;->getTime()J

    move-result-wide v7

    cmp-long v5, v5, v7

    if-lez v5, :cond_2c

    :cond_4c
    move-object v3, v4

    goto :goto_2c

    :cond_4e
    if-eqz v3, :cond_53

    .line 386
    invoke-direct {p0, v3}, Lcom/guia/paris/MainActivity;->sendLocation(Landroid/location/Location;)V

    .line 387
    :cond_53
    new-instance v2, Lcom/guia/paris/MainActivity$5;

    invoke-direct {v2, p0}, Lcom/guia/paris/MainActivity$5;-><init>(Lcom/guia/paris/MainActivity;)V

    const/4 v3, 0x2

    new-array v4, v3, [Ljava/lang/String;

    const-string v5, "network"

    const/4 v6, 0x0

    aput-object v5, v4, v6

    const-string v5, "gps"

    aput-object v5, v4, v1

    :goto_64
    if-ge v6, v3, :cond_7d

    .line 393
    aget-object v1, v4, v6

    .line 394
    invoke-virtual {v0, v1}, Landroid/location/LocationManager;->isProviderEnabled(Ljava/lang/String;)Z

    move-result v5

    if-eqz v5, :cond_75

    invoke-static {}, Landroid/os/Looper;->getMainLooper()Landroid/os/Looper;

    move-result-object v5

    invoke-virtual {v0, v1, v2, v5}, Landroid/location/LocationManager;->requestSingleUpdate(Ljava/lang/String;Landroid/location/LocationListener;Landroid/os/Looper;)V
    :try_end_75
    .catchall {:try_start_1a .. :try_end_75} :catchall_78

    :cond_75
    add-int/lit8 v6, v6, 0x1

    goto :goto_64

    :catchall_78
    const-string v0, "window.onLocation&&onLocation(null)"

    .line 397
    invoke-direct {p0, v0}, Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V

    :cond_7d
    return-void
.end method

.method private routeFromBrowser(Landroid/webkit/WebView;Landroid/net/Uri;)Z
    .registers 6

    .line 579
    invoke-virtual {p2}, Landroid/net/Uri;->getScheme()Ljava/lang/String;

    move-result-object v0

    if-nez v0, :cond_9

    const-string v0, ""

    goto :goto_d

    :cond_9
    invoke-virtual {p2}, Landroid/net/Uri;->getScheme()Ljava/lang/String;

    move-result-object v0

    :goto_d
    const-string v1, "http"

    .line 580
    invoke-virtual {v0, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v2

    if-nez v2, :cond_4d

    const-string v2, "https"

    invoke-virtual {v0, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v2

    if-nez v2, :cond_4d

    const-string v2, "about"

    invoke-virtual {v0, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v2

    if-eqz v2, :cond_26

    goto :goto_4d

    :cond_26
    const-string v2, "intent"

    .line 581
    invoke-virtual {v0, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v0

    const/4 v2, 0x1

    if-eqz v0, :cond_49

    .line 584
    :try_start_2f
    invoke-virtual {p2}, Landroid/net/Uri;->toString()Ljava/lang/String;

    move-result-object p2

    invoke-static {p2, v2}, Landroid/content/Intent;->parseUri(Ljava/lang/String;I)Landroid/content/Intent;

    move-result-object p2

    const-string v0, "browser_fallback_url"

    .line 585
    invoke-virtual {p2, v0}, Landroid/content/Intent;->getStringExtra(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p2

    if-eqz p2, :cond_48

    .line 586
    invoke-virtual {p2, v1}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z

    move-result v0

    if-eqz v0, :cond_48

    invoke-virtual {p1, p2}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V
    :try_end_48
    .catch Ljava/lang/Exception; {:try_start_2f .. :try_end_48} :catch_48

    :catch_48
    :cond_48
    return v2

    .line 590
    :cond_49
    invoke-direct {p0, p2}, Lcom/guia/paris/MainActivity;->openOutside(Landroid/net/Uri;)V

    return v2

    :cond_4d
    :goto_4d
    const/4 p1, 0x0

    return p1
.end method

.method private routeFromGuide(Landroid/net/Uri;)Z
    .registers 5

    .line 561
    invoke-virtual {p1}, Landroid/net/Uri;->getScheme()Ljava/lang/String;

    move-result-object v0

    if-nez v0, :cond_9

    const-string v0, ""

    goto :goto_d

    :cond_9
    invoke-virtual {p1}, Landroid/net/Uri;->getScheme()Ljava/lang/String;

    move-result-object v0

    :goto_d
    const-string v1, "file"

    .line 562
    invoke-virtual {v0, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v1

    if-eqz v1, :cond_17

    const/4 p1, 0x0

    return p1

    :cond_17
    const-string v1, "http"

    .line 563
    invoke-virtual {v0, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v1

    const/4 v2, 0x1

    if-nez v1, :cond_2d

    const-string v1, "https"

    invoke-virtual {v0, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v0

    if-eqz v0, :cond_29

    goto :goto_2d

    .line 573
    :cond_29
    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->openOutside(Landroid/net/Uri;)V

    return v2

    .line 565
    :cond_2d
    :goto_2d
    invoke-static {p1}, Lcom/guia/paris/MainActivity;->isGoogleMaps(Landroid/net/Uri;)Z

    move-result v0

    if-eqz v0, :cond_51

    const-string v0, "origin"

    invoke-virtual {p1, v0}, Landroid/net/Uri;->getQueryParameter(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    if-nez v0, :cond_51

    .line 566
    invoke-virtual {p1}, Landroid/net/Uri;->getPath()Ljava/lang/String;

    move-result-object v0

    if-eqz v0, :cond_51

    invoke-virtual {p1}, Landroid/net/Uri;->getPath()Ljava/lang/String;

    move-result-object v0

    const-string v1, "/dir"

    invoke-virtual {v0, v1}, Ljava/lang/String;->contains(Ljava/lang/CharSequence;)Z

    move-result v0

    if-eqz v0, :cond_51

    .line 567
    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->openOutside(Landroid/net/Uri;)V

    goto :goto_58

    .line 569
    :cond_51
    invoke-virtual {p1}, Landroid/net/Uri;->toString()Ljava/lang/String;

    move-result-object p1

    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->openBrowser(Ljava/lang/String;)V

    :goto_58
    return v2
.end method

.method private sendLocation(Landroid/location/Location;)V
    .registers 6

    .line 402
    new-instance v0, Ljava/lang/StringBuilder;

    const-string v1, "window.onLocation&&onLocation("

    invoke-direct {v0, v1}, Ljava/lang/StringBuilder;-><init>(Ljava/lang/String;)V

    invoke-virtual {p1}, Landroid/location/Location;->getLatitude()D

    move-result-wide v1

    invoke-virtual {v0, v1, v2}, Ljava/lang/StringBuilder;->append(D)Ljava/lang/StringBuilder;

    const-string v1, ","

    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p1}, Landroid/location/Location;->getLongitude()D

    move-result-wide v2

    invoke-virtual {v0, v2, v3}, Ljava/lang/StringBuilder;->append(D)Ljava/lang/StringBuilder;

    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p1}, Landroid/location/Location;->getAccuracy()F

    move-result p1

    invoke-virtual {v0, p1}, Ljava/lang/StringBuilder;->append(F)Ljava/lang/StringBuilder;

    const-string p1, ")"

    invoke-virtual {v0, p1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object p1

    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V

    return-void
.end method

.method private setup(Landroid/webkit/WebView;)V
    .registers 4

    .line 447
    invoke-virtual {p1}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;

    move-result-object p1

    const/4 v0, 0x1

    .line 448
    invoke-virtual {p1, v0}, Landroid/webkit/WebSettings;->setJavaScriptEnabled(Z)V

    .line 449
    invoke-virtual {p1, v0}, Landroid/webkit/WebSettings;->setDomStorageEnabled(Z)V

    const/16 v1, 0x64

    .line 450
    invoke-virtual {p1, v1}, Landroid/webkit/WebSettings;->setTextZoom(I)V

    .line 451
    invoke-virtual {p1, v0}, Landroid/webkit/WebSettings;->setGeolocationEnabled(Z)V

    const/4 v0, 0x0

    .line 452
    invoke-virtual {p1, v0}, Landroid/webkit/WebSettings;->setSupportMultipleWindows(Z)V

    return-void
.end method

.method private startListening()V
    .registers 4

    .line 283
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;

    if-eqz v0, :cond_7

    invoke-virtual {v0}, Landroid/speech/tts/TextToSpeech;->stop()I

    .line 284
    :cond_7
    new-instance v0, Landroid/content/Intent;

    const-string v1, "android.speech.action.RECOGNIZE_SPEECH"

    invoke-direct {v0, v1}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    const-string v1, "android.speech.extra.LANGUAGE_MODEL"

    const-string v2, "free_form"

    .line 285
    invoke-virtual {v0, v1, v2}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;

    const-string v1, "android.speech.extra.LANGUAGE"

    sget-object v2, Lcom/guia/paris/MainActivity;->sLang:Ljava/lang/String;

    if-nez v2, :lang_ok

    const-string v2, "es-ES"

    :lang_ok
    .line 286
    invoke-virtual {v0, v1, v2}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;

    const-string v1, "android.speech.extra.LANGUAGE_PREFERENCE"

    invoke-virtual {v0, v1, v2}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;

    const-string v1, "android.speech.extra.PROMPT"

    sget-object v2, Lcom/guia/paris/MainActivity;->sPrompt:Ljava/lang/String;

    if-nez v2, :prompt_ok

    const-string v2, "Pregunta lo que quieras"

    :prompt_ok

    .line 287
    invoke-virtual {v0, v1, v2}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;

    const/16 v1, 0x15

    .line 289
    :try_start_25
    invoke-virtual {p0, v0, v1}, Lcom/guia/paris/MainActivity;->startActivityForResult(Landroid/content/Intent;I)V
    :try_end_28
    .catch Landroid/content/ActivityNotFoundException; {:try_start_25 .. :try_end_28} :catch_29

    goto :goto_38

    :catch_29
    const-string v0, "Este m\u00c3\u00b3vil no tiene dictado por voz instalado"

    const/4 v1, 0x1

    .line 291
    invoke-static {p0, v0, v1}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;

    move-result-object v0

    invoke-virtual {v0}, Landroid/widget/Toast;->show()V

    const-string v0, "window.onVoice&&onVoice(\"\")"

    .line 292
    invoke-direct {p0, v0}, Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V

    :goto_38
    return-void
.end method

.method private stream(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
    .registers 13

    const-string v0, "UTF-8"

    const-string v1, ")"

    const-string v2, ","

    const-string v3, "window.aiDone&&aiDone("

    const/4 v4, 0x1

    const/4 v5, 0x0

    .line 206
    :try_start_a
    new-instance v6, Ljava/net/URL;

    const-string v7, "https://api.anthropic.com/v1/messages"

    invoke-direct {v6, v7}, Ljava/net/URL;-><init>(Ljava/lang/String;)V

    invoke-virtual {v6}, Ljava/net/URL;->openConnection()Ljava/net/URLConnection;

    move-result-object v6

    check-cast v6, Ljava/net/HttpURLConnection;
    :try_end_17
    .catch Ljava/lang/Exception; {:try_start_a .. :try_end_17} :catch_135
    .catchall {:try_start_a .. :try_end_17} :catchall_133

    .line 207
    :try_start_17
    iget-object v5, p0, Lcom/guia/paris/MainActivity;->calls:Ljava/util/Map;

    invoke-interface {v5, p1, v6}, Ljava/util/Map;->put(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;

    const-string v5, "POST"

    .line 208
    invoke-virtual {v6, v5}, Ljava/net/HttpURLConnection;->setRequestMethod(Ljava/lang/String;)V

    const/16 v5, 0x4e20

    .line 209
    invoke-virtual {v6, v5}, Ljava/net/HttpURLConnection;->setConnectTimeout(I)V

    const v5, 0x2bf20

    .line 210
    invoke-virtual {v6, v5}, Ljava/net/HttpURLConnection;->setReadTimeout(I)V

    .line 211
    invoke-virtual {v6, v4}, Ljava/net/HttpURLConnection;->setDoOutput(Z)V

    const-string v5, "content-type"

    const-string v7, "application/json"

    .line 212
    invoke-virtual {v6, v5, v7}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    const-string v5, "accept"

    const-string v7, "text/event-stream"

    .line 213
    invoke-virtual {v6, v5, v7}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    const-string v5, "x-api-key"

    .line 214
    invoke-virtual {v6, v5, p3}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    const-string p3, "anthropic-version"

    const-string v5, "2026-10-21"

    .line 215
    invoke-virtual {v6, p3, v5}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    const-string p3, "anthropic-beta"

    const-string v5, "server-side-fallback-2026-07-01"

    .line 216
    invoke-virtual {v6, p3, v5}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    if-eqz p4, :cond_5d

    .line 217
    invoke-virtual {p4}, Ljava/lang/String;->length()I

    move-result p3

    if-lez p3, :cond_5d

    const-string p3, "anthropic-workspace-id"

    invoke-virtual {v6, p3, p4}, Ljava/net/HttpURLConnection;->setRequestProperty(Ljava/lang/String;Ljava/lang/String;)V

    .line 218
    :cond_5d
    invoke-virtual {p2, v0}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B

    move-result-object p2

    .line 219
    array-length p3, p2

    invoke-virtual {v6, p3}, Ljava/net/HttpURLConnection;->setFixedLengthStreamingMode(I)V

    .line 220
    invoke-virtual {v6}, Ljava/net/HttpURLConnection;->getOutputStream()Ljava/io/OutputStream;

    move-result-object p3

    .line 221
    invoke-virtual {p3, p2}, Ljava/io/OutputStream;->write([B)V

    .line 222
    invoke-virtual {p3}, Ljava/io/OutputStream;->close()V

    .line 224
    invoke-virtual {v6}, Ljava/net/HttpURLConnection;->getResponseCode()I

    move-result p2

    const/16 p3, 0xc8

    if-eq p2, p3, :cond_b0

    .line 226
    new-instance p3, Ljava/lang/StringBuilder;

    invoke-direct {p3, v3}, Ljava/lang/StringBuilder;-><init>(Ljava/lang/String;)V

    invoke-static {p1}, Lcom/guia/paris/MainActivity;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p4

    invoke-virtual {p3, p4}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p3, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p3, p2}, Ljava/lang/StringBuilder;->append(I)Ljava/lang/StringBuilder;

    invoke-virtual {p3, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v6}, Ljava/net/HttpURLConnection;->getErrorStream()Ljava/io/InputStream;

    move-result-object p2

    invoke-static {p2}, Lcom/guia/paris/MainActivity;->readAll(Ljava/io/InputStream;)Ljava/lang/String;

    move-result-object p2

    invoke-static {p2}, Lcom/guia/paris/MainActivity;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p2

    invoke-virtual {p3, p2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p3, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p3}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object p2

    invoke-direct {p0, p2}, Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V
    :try_end_a5
    .catch Ljava/lang/Exception; {:try_start_17 .. :try_end_a5} :catch_130
    .catchall {:try_start_17 .. :try_end_a5} :catchall_12d

    .line 242
    iget-object p2, p0, Lcom/guia/paris/MainActivity;->calls:Ljava/util/Map;

    invoke-interface {p2, p1}, Ljava/util/Map;->remove(Ljava/lang/Object;)Ljava/lang/Object;

    if-eqz v6, :cond_af

    .line 243
    invoke-virtual {v6}, Ljava/net/HttpURLConnection;->disconnect()V

    :cond_af
    return-void

    .line 229
    :cond_b0
    :try_start_b0
    new-instance p2, Ljava/io/BufferedReader;

    new-instance p3, Ljava/io/InputStreamReader;

    invoke-virtual {v6}, Ljava/net/HttpURLConnection;->getInputStream()Ljava/io/InputStream;

    move-result-object p4

    invoke-direct {p3, p4, v0}, Ljava/io/InputStreamReader;-><init>(Ljava/io/InputStream;Ljava/lang/String;)V

    invoke-direct {p2, p3}, Ljava/io/BufferedReader;-><init>(Ljava/io/Reader;)V

    .line 231
    :cond_be
    :goto_be
    invoke-virtual {p2}, Ljava/io/BufferedReader;->readLine()Ljava/lang/String;

    move-result-object p3

    if-eqz p3, :cond_104

    const-string p4, "data:"

    .line 232
    invoke-virtual {p3, p4}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z

    move-result p4

    if-nez p4, :cond_cd

    goto :goto_be

    :cond_cd
    const/4 p4, 0x5

    .line 233
    invoke-virtual {p3, p4}, Ljava/lang/String;->substring(I)Ljava/lang/String;

    move-result-object p3

    invoke-virtual {p3}, Ljava/lang/String;->trim()Ljava/lang/String;

    move-result-object p3

    const-string p4, "{"

    .line 234
    invoke-virtual {p3, p4}, Ljava/lang/String;->startsWith(Ljava/lang/String;)Z

    move-result p4

    if-eqz p4, :cond_be

    new-instance p4, Ljava/lang/StringBuilder;

    invoke-direct {p4}, Ljava/lang/StringBuilder;-><init>()V

    const-string v0, "window.aiData&&aiData("

    invoke-virtual {p4, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-static {p1}, Lcom/guia/paris/MainActivity;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {p4, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p4, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-static {p3}, Lcom/guia/paris/MainActivity;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p3

    invoke-virtual {p4, p3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p4, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p4}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object p3

    invoke-direct {p0, p3}, Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V

    goto :goto_be

    .line 236
    :cond_104
    invoke-virtual {p2}, Ljava/io/BufferedReader;->close()V

    .line 237
    new-instance p2, Ljava/lang/StringBuilder;

    invoke-direct {p2}, Ljava/lang/StringBuilder;-><init>()V

    invoke-virtual {p2, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-static {p1}, Lcom/guia/paris/MainActivity;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p3

    invoke-virtual {p2, p3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string p3, ",200,\"\")"

    invoke-virtual {p2, p3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p2}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object p2

    invoke-direct {p0, p2}, Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V
    :try_end_122
    .catch Ljava/lang/Exception; {:try_start_b0 .. :try_end_122} :catch_130
    .catchall {:try_start_b0 .. :try_end_122} :catchall_12d

    .line 242
    iget-object p2, p0, Lcom/guia/paris/MainActivity;->calls:Ljava/util/Map;

    invoke-interface {p2, p1}, Ljava/util/Map;->remove(Ljava/lang/Object;)Ljava/lang/Object;

    if-eqz v6, :cond_17f

    .line 243
    invoke-virtual {v6}, Ljava/net/HttpURLConnection;->disconnect()V

    goto :goto_17f

    :catchall_12d
    move-exception p2

    move-object v5, v6

    goto :goto_180

    :catch_130
    move-exception p2

    move-object v5, v6

    goto :goto_136

    :catchall_133
    move-exception p2

    goto :goto_180

    :catch_135
    move-exception p2

    .line 239
    :goto_136
    :try_start_136
    iget-object p3, p0, Lcom/guia/paris/MainActivity;->calls:Ljava/util/Map;

    invoke-interface {p3, p1}, Ljava/util/Map;->containsKey(Ljava/lang/Object;)Z

    move-result p3

    const/4 p4, 0x0

    if-nez p3, :cond_140

    goto :goto_141

    :cond_140
    move v4, p4

    .line 240
    :goto_141
    new-instance p3, Ljava/lang/StringBuilder;

    invoke-direct {p3}, Ljava/lang/StringBuilder;-><init>()V

    invoke-virtual {p3, v3}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-static {p1}, Lcom/guia/paris/MainActivity;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {p3, v0}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p3, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    if-eqz v4, :cond_156

    const/4 p4, -0x1

    :cond_156
    invoke-virtual {p3, p4}, Ljava/lang/StringBuilder;->append(I)Ljava/lang/StringBuilder;

    invoke-virtual {p3, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p2}, Ljava/lang/Exception;->getMessage()Ljava/lang/String;

    move-result-object p2

    invoke-static {p2}, Ljava/lang/String;->valueOf(Ljava/lang/Object;)Ljava/lang/String;

    move-result-object p2

    invoke-static {p2}, Lcom/guia/paris/MainActivity;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p2

    invoke-virtual {p3, p2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p3, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p3}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object p2

    invoke-direct {p0, p2}, Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V
    :try_end_175
    .catchall {:try_start_136 .. :try_end_175} :catchall_133

    .line 242
    iget-object p2, p0, Lcom/guia/paris/MainActivity;->calls:Ljava/util/Map;

    invoke-interface {p2, p1}, Ljava/util/Map;->remove(Ljava/lang/Object;)Ljava/lang/Object;

    if-eqz v5, :cond_17f

    .line 243
    invoke-virtual {v5}, Ljava/net/HttpURLConnection;->disconnect()V

    :cond_17f
    :goto_17f
    return-void

    .line 242
    :goto_180
    iget-object p3, p0, Lcom/guia/paris/MainActivity;->calls:Ljava/util/Map;

    invoke-interface {p3, p1}, Ljava/util/Map;->remove(Ljava/lang/Object;)Ljava/lang/Object;

    if-eqz v5, :cond_18a

    .line 243
    invoke-virtual {v5}, Ljava/net/HttpURLConnection;->disconnect()V

    .line 244
    :cond_18a
    throw p2
.end method


# virtual methods
.method protected onActivityResult(IILandroid/content/Intent;)V
    .registers 6

    .line 409
    invoke-super {p0, p1, p2, p3}, Landroid/app/Activity;->onActivityResult(IILandroid/content/Intent;)V

    invoke-static {p0, p1, p2, p3}, Lcom/guia/paris/Files;->result(Lcom/guia/paris/MainActivity;IILandroid/content/Intent;)Z

    move-result v0

    if-eqz v0, :not_files

    return-void

    :not_files

    const/16 v0, 0x15

    const/4 v1, -0x1

    if-ne p1, v0, :cond_3f

    if-ne p2, v1, :cond_22

    if-eqz p3, :cond_22

    const-string p1, "android.speech.extra.RESULTS"

    .line 413
    invoke-virtual {p3, p1}, Landroid/content/Intent;->getStringArrayListExtra(Ljava/lang/String;)Ljava/util/ArrayList;

    move-result-object p1

    if-eqz p1, :cond_22

    .line 414
    invoke-virtual {p1}, Ljava/util/ArrayList;->isEmpty()Z

    move-result p2

    if-nez p2, :cond_22

    const/4 p2, 0x0

    invoke-virtual {p1, p2}, Ljava/util/ArrayList;->get(I)Ljava/lang/Object;

    move-result-object p1

    check-cast p1, Ljava/lang/String;

    goto :goto_24

    :cond_22
    const-string p1, ""

    .line 416
    :goto_24
    new-instance p2, Ljava/lang/StringBuilder;

    const-string p3, "window.onVoice&&onVoice("

    invoke-direct {p2, p3}, Ljava/lang/StringBuilder;-><init>(Ljava/lang/String;)V

    invoke-static {p1}, Lcom/guia/paris/MainActivity;->q(Ljava/lang/String;)Ljava/lang/String;

    move-result-object p1

    invoke-virtual {p2, p1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string p1, ")"

    invoke-virtual {p2, p1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {p2}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object p1

    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V

    goto :goto_6e

    :cond_3f
    const/16 v0, 0x16

    if-ne p1, v0, :cond_59

    if-ne p2, v1, :cond_6e

    .line 418
    invoke-static {p0}, Lcom/guia/paris/PhotoProvider;->file(Landroid/content/Context;)Ljava/io/File;

    move-result-object p1

    invoke-virtual {p1}, Ljava/io/File;->length()J

    move-result-wide p1

    const-wide/16 v0, 0x0

    cmp-long p1, p1, v0

    if-lez p1, :cond_6e

    sget-object p1, Lcom/guia/paris/PhotoProvider;->URI:Landroid/net/Uri;

    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->deliverPhoto(Landroid/net/Uri;)V

    goto :goto_6e

    :cond_59
    const/16 v0, 0x17

    if-ne p1, v0, :cond_6e

    if-ne p2, v1, :cond_6e

    if-eqz p3, :cond_6e

    .line 420
    invoke-virtual {p3}, Landroid/content/Intent;->getData()Landroid/net/Uri;

    move-result-object p1

    if-eqz p1, :cond_6e

    invoke-virtual {p3}, Landroid/content/Intent;->getData()Landroid/net/Uri;

    move-result-object p1

    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->deliverPhoto(Landroid/net/Uri;)V

    :cond_6e
    :goto_6e
    return-void
.end method

.method public onBackPressed()V
    .registers 4

    .line 641
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->panel:Landroid/widget/LinearLayout;

    invoke-virtual {v0}, Landroid/widget/LinearLayout;->getVisibility()I

    move-result v0

    if-nez v0, :cond_1a

    .line 642
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->canGoBack()Z

    move-result v0

    if-eqz v0, :cond_16

    iget-object v0, p0, Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->goBack()V

    goto :goto_19

    :cond_16
    invoke-direct {p0}, Lcom/guia/paris/MainActivity;->closeBrowser()V

    :goto_19
    return-void

    .line 646
    :cond_1a
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->guide:Landroid/webkit/WebView;

    new-instance v1, Lcom/guia/paris/MainActivity$11;

    invoke-direct {v1, p0}, Lcom/guia/paris/MainActivity$11;-><init>(Lcom/guia/paris/MainActivity;)V

    const-string v2, "(window.appBack&&window.appBack())===true"

    invoke-virtual {v0, v2, v1}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V

    return-void
.end method

.method protected onCreate(Landroid/os/Bundle;)V
    .registers 6

    .line 97
    invoke-super {p0, p1}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V

    .line 98
    invoke-virtual {p0}, Lcom/guia/paris/MainActivity;->getWindow()Landroid/view/Window;

    move-result-object p1

    sget v0, Lcom/guia/paris/MainActivity;->NAVY:I

    invoke-virtual {p1, v0}, Landroid/view/Window;->setStatusBarColor(I)V

    .line 99
    invoke-virtual {p0}, Lcom/guia/paris/MainActivity;->getWindow()Landroid/view/Window;

    move-result-object p1

    invoke-virtual {p1, v0}, Landroid/view/Window;->setNavigationBarColor(I)V

    const-string p1, "asistente"

    const/4 v1, 0x0

    .line 100
    invoke-virtual {p0, p1, v1}, Lcom/guia/paris/MainActivity;->getSharedPreferences(Ljava/lang/String;I)Landroid/content/SharedPreferences;

    move-result-object p1

    iput-object p1, p0, Lcom/guia/paris/MainActivity;->prefs:Landroid/content/SharedPreferences;

    .line 102
    new-instance p1, Landroid/widget/FrameLayout;

    invoke-direct {p1, p0}, Landroid/widget/FrameLayout;-><init>(Landroid/content/Context;)V

    .line 103
    invoke-virtual {p1, v0}, Landroid/widget/FrameLayout;->setBackgroundColor(I)V

    .line 105
    new-instance v0, Landroid/webkit/WebView;

    invoke-direct {v0, p0}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V

    iput-object v0, p0, Lcom/guia/paris/MainActivity;->guide:Landroid/webkit/WebView;

    .line 106
    invoke-direct {p0, v0}, Lcom/guia/paris/MainActivity;->setup(Landroid/webkit/WebView;)V

    .line 107
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->guide:Landroid/webkit/WebView;

    new-instance v2, Lcom/guia/paris/MainActivity$Bridge;

    const/4 v3, 0x0

    invoke-direct {v2, p0, v3}, Lcom/guia/paris/MainActivity$Bridge;-><init>(Lcom/guia/paris/MainActivity;Lcom/guia/paris/MainActivity$1;)V

    const-string v3, "Android"

    invoke-virtual {v0, v2, v3}, Landroid/webkit/WebView;->addJavascriptInterface(Ljava/lang/Object;Ljava/lang/String;)V

    .line 108
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->guide:Landroid/webkit/WebView;

    new-instance v2, Lcom/guia/paris/MainActivity$1;

    invoke-direct {v2, p0}, Lcom/guia/paris/MainActivity$1;-><init>(Lcom/guia/paris/MainActivity;)V

    invoke-virtual {v0, v2}, Landroid/webkit/WebView;->setWebViewClient(Landroid/webkit/WebViewClient;)V

    .line 114
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->guide:Landroid/webkit/WebView;

    invoke-static {}, Lcom/guia/paris/MainActivity;->match()Landroid/widget/FrameLayout$LayoutParams;

    move-result-object v2

    invoke-virtual {p1, v0, v2}, Landroid/widget/FrameLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V

    .line 116
    invoke-direct {p0}, Lcom/guia/paris/MainActivity;->buildBrowserPanel()Landroid/widget/LinearLayout;

    move-result-object v0

    iput-object v0, p0, Lcom/guia/paris/MainActivity;->panel:Landroid/widget/LinearLayout;

    const/16 v2, 0x8

    .line 117
    invoke-virtual {v0, v2}, Landroid/widget/LinearLayout;->setVisibility(I)V

    .line 118
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->panel:Landroid/widget/LinearLayout;

    invoke-static {}, Lcom/guia/paris/MainActivity;->match()Landroid/widget/FrameLayout$LayoutParams;

    move-result-object v2

    invoke-virtual {p1, v0, v2}, Landroid/widget/FrameLayout;->addView(Landroid/view/View;Landroid/view/ViewGroup$LayoutParams;)V

    .line 120
    invoke-virtual {p0, p1}, Lcom/guia/paris/MainActivity;->setContentView(Landroid/view/View;)V

    .line 121
    invoke-direct {p0}, Lcom/guia/paris/MainActivity;->initSpeech()V

    .line 123
    invoke-virtual {p0}, Lcom/guia/paris/MainActivity;->getResources()Landroid/content/res/Resources;

    move-result-object p1

    invoke-virtual {p1}, Landroid/content/res/Resources;->getConfiguration()Landroid/content/res/Configuration;

    move-result-object p1

    iget p1, p1, Landroid/content/res/Configuration;->uiMode:I

    and-int/lit8 p1, p1, 0x30

    const/16 v0, 0x20

    if-ne p1, v0, :cond_79

    const/4 v1, 0x1

    .line 125
    :cond_79
    iget-object p1, p0, Lcom/guia/paris/MainActivity;->guide:Landroid/webkit/WebView;

    if-eqz v1, :cond_80

    const-string v0, "?dark=1"

    goto :goto_82

    :cond_80
    const-string v0, ""

    :goto_82
    const-string v1, "file:///android_asset/index.html"

    invoke-virtual {v1, v0}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    invoke-virtual {p1, v0}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V

    return-void
.end method

.method protected onDestroy()V
    .registers 2

    .line 667
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;

    if-eqz v0, :cond_c

    .line 668
    invoke-virtual {v0}, Landroid/speech/tts/TextToSpeech;->stop()I

    .line 669
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->tts:Landroid/speech/tts/TextToSpeech;

    invoke-virtual {v0}, Landroid/speech/tts/TextToSpeech;->shutdown()V

    .line 671
    :cond_c
    invoke-super {p0}, Landroid/app/Activity;->onDestroy()V

    return-void
.end method

.method protected onPause()V
    .registers 2

    .line 655
    invoke-super {p0}, Landroid/app/Activity;->onPause()V

    .line 656
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->onPause()V

    return-void
.end method

.method public onRequestPermissionsResult(I[Ljava/lang/String;[I)V
    .registers 8

    .line 427
    array-length p2, p3

    const/4 v0, 0x0

    move v1, v0

    move v2, v1

    :goto_4
    if-ge v1, p2, :cond_11

    aget v3, p3, v1

    if-nez v3, :cond_c

    const/4 v3, 0x1

    goto :goto_d

    :cond_c
    move v3, v0

    :goto_d
    or-int/2addr v2, v3

    add-int/lit8 v1, v1, 0x1

    goto :goto_4

    :cond_11
    const/4 p2, 0x7

    if-ne p1, p2, :cond_21

    .line 428
    iget-object p2, p0, Lcom/guia/paris/MainActivity;->geoCallback:Landroid/webkit/GeolocationPermissions$Callback;

    if-eqz p2, :cond_21

    .line 429
    iget-object p1, p0, Lcom/guia/paris/MainActivity;->geoOrigin:Ljava/lang/String;

    invoke-interface {p2, p1, v2, v0}, Landroid/webkit/GeolocationPermissions$Callback;->invoke(Ljava/lang/String;ZZ)V

    const/4 p1, 0x0

    .line 430
    iput-object p1, p0, Lcom/guia/paris/MainActivity;->geoCallback:Landroid/webkit/GeolocationPermissions$Callback;

    goto :goto_30

    :cond_21
    const/16 p2, 0x8

    if-ne p1, p2, :cond_30

    if-eqz v2, :cond_2b

    .line 432
    invoke-direct {p0}, Lcom/guia/paris/MainActivity;->requestLocation()V

    goto :goto_30

    :cond_2b
    const-string p1, "window.onLocation&&onLocation(null)"

    invoke-direct {p0, p1}, Lcom/guia/paris/MainActivity;->js(Ljava/lang/String;)V

    :cond_30
    :goto_30
    return-void
.end method

.method protected onResume()V
    .registers 2

    .line 661
    invoke-super {p0}, Landroid/app/Activity;->onResume()V

    .line 662
    iget-object v0, p0, Lcom/guia/paris/MainActivity;->browser:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->onResume()V

    return-void
.end method
