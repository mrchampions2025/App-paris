import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Firma de release: se lee de keystore.properties (no versionado) o de variables
// de entorno. Si no hay ninguna, el APK de release se firma con la clave debug
// para que siga siendo instalable.
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun signingValue(key: String, env: String): String? =
    keystoreProps.getProperty(key) ?: System.getenv(env)

val webDist = rootProject.file("../web/dist")

android {
    namespace = "com.pliegopdf.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.pliegopdf.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "1.1.0"
    }

    signingConfigs {
        create("release") {
            val store = signingValue("storeFile", "PLIEGO_KEYSTORE")
            if (store != null) {
                storeFile = rootProject.file(store)
                storePassword = signingValue("storePassword", "PLIEGO_KEYSTORE_PASSWORD")
                keyAlias = signingValue("keyAlias", "PLIEGO_KEY_ALIAS")
                keyPassword = signingValue("keyPassword", "PLIEGO_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            val release = signingConfigs.getByName("release")
            signingConfig = if (release.storeFile != null) release else signingConfigs.getByName("debug")
        }
    }

    // La interfaz web compilada (../web/dist) se empaqueta tal cual como assets.
    sourceSets["main"].assets.srcDir(webDist)

    androidResources {
        // Ya vienen comprimidos; así se sirven sin descomprimir en memoria.
        noCompress += listOf("gz", "wasm")
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        buildConfig = true
    }
    lint {
        checkReleaseBuilds = false
    }
}

tasks.register("checkWebDist") {
    doLast {
        if (!File(webDist, "index.html").exists()) {
            throw GradleException("Falta ../web/dist. Ejecuta antes: (cd ../web && npm ci && npm run build)")
        }
    }
}
tasks.named("preBuild") { dependsOn("checkWebDist") }

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
}
