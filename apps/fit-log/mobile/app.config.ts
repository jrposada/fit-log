import type { ConfigContext, ExpoConfig } from 'expo/config';

// Extends app.json with values that come from the environment at build time.
// GOOGLE_MAPS_ANDROID_API_KEY: Android maps use Google (iOS uses Apple Maps),
// which shows a blank map without a key. Not EXPO_PUBLIC_: it goes into the
// native manifest, not the JavaScript bundle.
export default ({ config }: ConfigContext): ExpoConfig => {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;

  return {
    ...config,
    name: config.name ?? 'FIT Log',
    slug: config.slug ?? 'fit-log-app-mobile',
    android: {
      ...config.android,
      ...(googleMapsApiKey && {
        config: {
          ...config.android?.config,
          googleMaps: { apiKey: googleMapsApiKey },
        },
      }),
    },
  };
};
