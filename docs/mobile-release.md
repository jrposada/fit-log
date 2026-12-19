# Mobile app on a device

The fit-log app isn't in the App Store or Play Store yet. Until then, install it on an iPhone from a Mac with a free Apple ID, or install the Android APK that a GitHub Action builds.

## iPhone with a free Apple ID

A free Apple ID signs the app for 7 days. After that it won't open until you install it again (step 6), and the data on the phone is kept. A free account can have at most 3 sideloaded apps on a device and can't use push notifications.

Once, on the Mac:

1. Install Xcode from the App Store and open it once to install its components. In **Xcode → Settings → Accounts**, add your Apple ID; Xcode creates a "Personal Team" for it.
2. In `apps/fit-log/mobile`, copy `.example.env.production` to `.env.production`. It points the app at the production backend (`api.jrposada.dev`); it is gitignored. Release builds read it instead of `.env`, but a `.env.local` would override it.
3. Generate the native project and open it:

   ```bash
   cd apps/fit-log/mobile
   npx expo prebuild -p ios
   open ios/FITLog.xcworkspace
   ```

4. In Xcode, select the **FITLog** target → **Signing & Capabilities**, tick **Automatically manage signing** and pick your Personal Team. If Xcode says the bundle identifier `jrposada.fitlogappmobile` isn't available, change it in `app.json` (`ios.bundleIdentifier`) and run `npx expo prebuild -p ios --clean` again.

Once, on the iPhone:

5. Connect it to the Mac by cable and tap **Trust**. Turn on **Settings → Privacy & Security → Developer Mode** and restart when asked (the option appears after the phone has been connected to Xcode).

Each install (and every 7 days):

6. From `apps/fit-log/mobile`, with the phone connected and unlocked:

   ```bash
   pnpm ios:device
   ```

   It builds a Release build, which bundles the JavaScript into the app, so it runs without the dev server.

7. The first time only: on the iPhone, open **Settings → General → VPN & Device Management**, tap your Apple ID and **Trust**.

Then sign in and upload an image to check the whole path. If sign-in reaches a local address instead of `api.jrposada.dev`, the build didn't read `.env.production`: check for a `.env.local`, or copy the values into `.env`, and run step 6 again.

### After changing native config

Changes to `app.json`, a new native dependency or an Expo SDK upgrade need the native project regenerated: `npx expo prebuild -p ios --clean`, then pick the team again (step 4). JavaScript-only changes just need step 6.

## Notes

- The login callback is `fitlog://auth/callback`: the app's `scheme` in `app.json`, the redirect in `src/features/auth/auth-service.ts` and the `fit-log-mobile` client in `infra/keycloak/realm-export.prod.json` must agree.
- Registration is off in the production realm (`registrationAllowed: false`), so the app's sign-up button can't create accounts there. Create users in the Keycloak admin console.

## Android APK

The **Mobile Android APK** workflow (Actions → Mobile Android APK → **Run workflow**, on `beta` or any branch) builds a release APK against the production backend and uploads it as the run's artifact. Download it on the phone (or copy it over), open it and allow installing from that source.

It is mostly untested: the app is tested on iPhone for now.

Repository secrets (Settings → Secrets and variables → Actions), all optional:

| Secret                        | Without it                                                                                         |
| ----------------------------- | -------------------------------------------------------------------------------------------------- |
| `GOOGLE_MAPS_ANDROID_API_KEY` | Maps are blank on Android. Create a key in Google Cloud with **Maps SDK for Android** enabled.      |
| `ANDROID_KEYSTORE_BASE64`     | The APK is signed with the public debug key, so anyone could ship an "update" for it.              |
| `ANDROID_KEYSTORE_PASSWORD`   |                                                                                                    |
| `ANDROID_KEY_ALIAS`           |                                                                                                    |
| `ANDROID_KEY_PASSWORD`        |                                                                                                    |

Create the keystore once and keep it (and its passwords) somewhere safe: an APK signed with a different key won't install over the old one, and a store release later needs the same key.

```bash
keytool -genkeypair -v -keystore fit-log-release.jks -alias fit-log \
  -keyalg RSA -keysize 2048 -validity 10000
base64 -i fit-log-release.jks | pbcopy   # paste as ANDROID_KEYSTORE_BASE64
```

Set `ANDROID_KEY_ALIAS` to `fit-log`. Without a separate key password, `ANDROID_KEY_PASSWORD` is the keystore password.

For a local build, with `.env.production` in place:

```bash
GOOGLE_MAPS_ANDROID_API_KEY=<key> npx expo prebuild -p android
npx expo run:android --variant release
```
