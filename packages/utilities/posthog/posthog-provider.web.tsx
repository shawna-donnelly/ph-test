import type { ReactNode } from 'react';
import { getConfig, webOptions } from './config';
import { PostHogProvider as PostHogWebProvider } from 'posthog-js/react';
import type { BeforeSendFn } from 'posthog-js';

import { PostHogFlagsGate } from './posthog-flags-gate.web';

type WebConfigOverride = Partial<typeof webOptions>;

type PostHogProviderProps = {
  children: ReactNode;
  config?: {
    session_recording?: WebConfigOverride['session_recording'];
  };
};

export const PostHogProvider = ({ children, config }: PostHogProviderProps) => {
  const before_send: BeforeSendFn = (event) => event;
  const baseConfig = getConfig(window.location.hostname, false);

  const mergedOptions = {
    ...webOptions,
    ...(config || {}),
    session_recording: config?.session_recording
      ? { ...webOptions.session_recording, ...config.session_recording }
      : webOptions.session_recording,
  };

  return (
    <PostHogWebProvider
      apiKey={baseConfig.apiKey}
      options={{ ...mergedOptions, before_send: before_send }}
    >
      <PostHogFlagsGate>{children}</PostHogFlagsGate>
    </PostHogWebProvider>
  );
};
