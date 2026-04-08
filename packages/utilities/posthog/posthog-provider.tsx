import type { ReactNode } from 'react';
import { getConfig, nativeOptions } from './config';
import {
  PostHogProvider as PostHogNativeProvider,
  type PostHogOptions,
} from 'posthog-react-native';

import { PostHogFlagsGate } from './posthog-flags-gate';

type NativeConfigOverride = Partial<typeof nativeOptions>;

type PostHogProviderProps = {
  children: ReactNode;
  config?: {
    sessionReplayConfig?: NativeConfigOverride['sessionReplayConfig'];
  };
  phOptions?: Partial<PostHogOptions>;
};

export const PostHogProvider = ({
  children,
  config,
  phOptions,
}: PostHogProviderProps) => {
  const baseConfig = getConfig('', true);

  const mergedOptions = {
    ...nativeOptions,
    ...(config || {}),
    sessionReplayConfig: config?.sessionReplayConfig
      ? { ...nativeOptions.sessionReplayConfig, ...config.sessionReplayConfig }
      : nativeOptions.sessionReplayConfig,
    ...phOptions,
  };

  return (
    <PostHogNativeProvider apiKey={baseConfig.apiKey} options={mergedOptions}>
      <PostHogFlagsGate>{children}</PostHogFlagsGate>
    </PostHogNativeProvider>
  );
};
