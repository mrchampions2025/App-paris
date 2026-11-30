.class Lcom/guia/paris/MainActivity$5;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Landroid/location/LocationListener;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/guia/paris/MainActivity;->requestLocation()V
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

    .line 387
    iput-object p1, p0, Lcom/guia/paris/MainActivity$5;->this$0:Lcom/guia/paris/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public onLocationChanged(Landroid/location/Location;)V
    .registers 3

    .line 388
    iget-object v0, p0, Lcom/guia/paris/MainActivity$5;->this$0:Lcom/guia/paris/MainActivity;

    # invokes: Lcom/guia/paris/MainActivity;->sendLocation(Landroid/location/Location;)V
    invoke-static {v0, p1}, Lcom/guia/paris/MainActivity;->access$1500(Lcom/guia/paris/MainActivity;Landroid/location/Location;)V

    return-void
.end method

.method public onProviderDisabled(Ljava/lang/String;)V
    .registers 2

    return-void
.end method

.method public onProviderEnabled(Ljava/lang/String;)V
    .registers 2

    return-void
.end method

.method public onStatusChanged(Ljava/lang/String;ILandroid/os/Bundle;)V
    .registers 4

    return-void
.end method
