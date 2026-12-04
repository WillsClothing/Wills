# Wills Clothing Android app

A small native Android app that shows the live store (https://willsclothing.com)
full screen, so the app always matches the website and the admin.

- WhatsApp, Instagram, Facebook, phone and other outside links open in their own apps.
- Back button goes back a page; links to willsclothing.com can open in the app.
- Invoice and barcode-label printing uses Android printing; CSV reports save to Downloads.
- Admin product photos can be picked from the phone.
- Shows a "You're offline" page with a retry button when there's no internet.

## Building

Every push that changes `android/` runs `.github/workflows/android-apk.yml`,
which builds an unsigned release APK and attaches it to the `android-test`
pre-release. Sign it with the Wills key before installing (the key is kept
out of this public repository).

Locally: open `android/` in Android Studio, or run `gradle assembleRelease`
(Gradle 8.11+, JDK 17, Android SDK 35).
