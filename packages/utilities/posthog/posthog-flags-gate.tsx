import React, { ReactNode, useEffect, useState } from 'react';

import { usePostHog } from './posthog-apis';
import { FLAGS_LOAD_TIMEOUT_MS } from './config';

type PostHogFlagsGateProps = {
  children: ReactNode;
};

export const PostHogFlagsGate = ({ children }: PostHogFlagsGateProps) => {
  const { featureFlagsAvailable } = usePostHog();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (featureFlagsAvailable) {
      return;
    }
    const timeoutId = setTimeout(
      () => setTimedOut(true),
      FLAGS_LOAD_TIMEOUT_MS
    );
    return () => clearTimeout(timeoutId);
  }, [featureFlagsAvailable]);

  if (!featureFlagsAvailable && !timedOut) {
    return null;
  }

  return <>{children}</>;
};
