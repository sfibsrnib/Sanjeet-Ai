# Ashi AI Assistant - Android Build Instructions

This project is built with React, TypeScript, and Capacitor to support both Web and Android.

## Prerequisites
- Node.js & npm
- Android Studio
- Java Development Kit (JDK) 17+

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Build the Web Project**
   ```bash
   npm run build
   ```

3. **Add Android Platform**
   ```bash
   npx cap add android
   ```

4. **Sync Capacitor**
   ```bash
   npx cap sync
   ```

5. **Open in Android Studio**
   ```bash
   npx cap open android
   ```

## Generating the APK

1. In Android Studio, wait for Gradle to finish syncing.
2. Go to **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
3. Once finished, a notification will appear with a link to the generated APK file.

## Permissions Handling
The app requires the following permissions in `AndroidManifest.xml` (Capacitor handles most of this, but ensure they are present):
- `android.permission.INTERNET`
- `android.permission.RECORD_AUDIO`
- `android.permission.CAMERA`
- `android.permission.MODIFY_AUDIO_SETTINGS`

## Gemini Live API Key
Ensure your `GEMINI_API_KEY` is set in the environment or passed via the AI Studio Secrets panel. For the APK, you may need to hardcode it or use a secure method to provide it at runtime.

## Features
- **Voice-to-Voice**: Real-time interaction with Ashi.
- **Vision**: Face detection and expression recognition.
- **Device Control**: Open websites, make calls, and more via voice commands.
- **Messaging**: Send messages on WhatsApp, SMS, Instagram, and Facebook using voice.
- **Web Search**: Ask Ashi to search for anything on the web.
- **Sassy Personality**: Ashi is witty, flirty, and smart.
