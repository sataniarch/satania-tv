import java.util.Properties

plugins {
    id("com.android.application")
}

val keystoreProps = Properties()
val keystoreFile = rootProject.file("keystore.properties")
if (keystoreFile.exists()) {
    keystoreFile.inputStream().use { keystoreProps.load(it) }
}

fun signingValue(name: String): String? =
    System.getenv(name) ?: keystoreProps.getProperty(name) ?: (project.findProperty(name) as String?)

android {
    namespace = "app.sataniarch.tv"
    compileSdk = 34

    defaultConfig {
        applicationId = "app.sataniarch.tv"
        minSdk = 24
        targetSdk = 34
        versionCode = 5
        versionName = "1.0.0"
    }

    val keystorePath = signingValue("SIGNING_KEYSTORE")
    signingConfigs {
        if (keystorePath != null) {
            create("release") {
                storeFile = rootProject.file(keystorePath)
                storePassword = signingValue("SIGNING_STORE_PASSWORD")
                keyAlias = signingValue("SIGNING_KEY_ALIAS")
                keyPassword = signingValue("SIGNING_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.11.0")
}

val checkWebAssets = tasks.register("checkWebAssets") {
    doLast {
        if (!file("src/main/assets/www/index.html").exists()) {
            throw GradleException("Web UI is missing from src/main/assets/www. Run `npm install && npm run android:assets` in the repository root first.")
        }
    }
}
tasks.configureEach { if (name == "preBuild") dependsOn(checkWebAssets) }
