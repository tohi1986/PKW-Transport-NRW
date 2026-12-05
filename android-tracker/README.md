# PKW Transport Tracker (Android)

Private driver app for the PKW Transport NRW location API. It supports Android 8 (API 26) and later. Native Java with Android SDK 36; no external app libraries.

## Run on a phone

Install the debug APK on a test device. Enter the private 64-character hexadecimal `TRACKER_TOKEN` configured on the Worker. Only save the token on the driver's private device; the optional remember feature encrypts it with Android Keystore (AES-GCM). The token is not included in the repository or APK.

Tap Start Tracking and explicitly confirm public location sharing. Grant precise location permission **while using the app** and notifications. Enable GPS. The foreground location service continues while the screen is off, subject to Android/device power management and connectivity. A persistent notification indicates sharing and includes a stop action. The service does not auto-start after reboot or process termination.

A new, fresh GPS fix is submitted approximately every 15 seconds. The Worker returns offline after 45 seconds without fresh fixes. Stop Tracking disables GPS collection immediately, sends a stop request for the current session, and clears the server location if connected. If offline, the last published location expires automatically.

Only share a service vehicle's location during business operations with the driver's informed agreement. Do not start tracking during personal trips. The public endpoint is public, not a private tracking portal.

## Build locally

Open this folder in Android Studio or use the Gradle wrapper with JDK 17+ and Android SDK platform 36 installed:

```bash
./gradlew :app:assembleDebug :app:lintDebug
```

Debug APK: `app/build/outputs/apk/debug/app-debug.apk`. This is a development build, not a release-signed Play Store distribution. The stable public API is currently `https://pkw-location-api.pkw-transport-nrw.workers.dev`. Production release signing and key custody must be established before delivery to the client.

For a dependency-free test build on Linux/macOS, install JDK 17+, Android SDK platform 36, Build Tools 35.0.0, and `zip`. Set `ANDROID_HOME` and run:

```bash
./scripts/build-test-apk.sh
```

The test APK is written to `build/native/PKW-Transport-Tracker-v0.1.0-debug.apk`. This alternative was compiled and its APK signature verified with native SDK tools. The Gradle plugin could not be resolved in the build environment, so Gradle lint and on-device testing are still outstanding.

## Phone test checklist

- Enter a private test token; reject a missing or invalid token.
- Grant precise location (not approximate) and notification permissions.
- Start sharing; check for a successful update and the system notification.
- On a separate device, check `GET /location`; verify the status is live only with a fresh position.
- Lock the phone for at least one minute and confirm updates in a safe test setting.
- Stop via the app and then test stopping via the notification; check that the API returns offline.
- Test disconnected network, GPS disabled, permission denied, process terminated, and reboot; no stale position should be presented as live.
