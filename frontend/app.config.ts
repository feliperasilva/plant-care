import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const allowCleartext = process.env.EAS_BUILD_PROFILE === 'preview';

  const plugins = (config.plugins ?? []).map((plugin) => {
    if (Array.isArray(plugin) && plugin[0] === 'expo-build-properties') {
      const pluginConfig = (plugin[1] ?? {}) as {
        android?: Record<string, unknown>;
        ios?: Record<string, unknown>;
      };

      return [
        plugin[0],
        {
          ...pluginConfig,
          android: {
            ...(pluginConfig.android ?? {}),
            ...(allowCleartext ? { usesCleartextTraffic: true } : {}),
          },
        },
      ];
    }

    return plugin;
  });

  return {
    ...config,
    name: config.name ?? 'PlantCare',
    slug: config.slug ?? 'frontend',
    plugins: plugins as ExpoConfig['plugins'],
  };
};
