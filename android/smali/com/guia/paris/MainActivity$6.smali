.class Lcom/guia/paris/MainActivity$6;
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

    .line 484
    iput-object p1, p0, Lcom/guia/paris/MainActivity$6;->this$0:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public onClick(Landroid/view/View;)V
    .registers 2

    .line 485
    iget-object p1, p0, Lcom/guia/paris/MainActivity$6;->this$0:Lcom/guia/paris/MainActivity;

    # invokes: Lcom/guia/paris/MainActivity;->closeBrowser()V
    invoke-static {p1}, Lcom/guia/paris/MainActivity;->access$1600(Lcom/guia/paris/MainActivity;)V

    return-void
.end method
