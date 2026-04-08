import { useEffect, useMemo, useRef, useState } from 'react';
import { usePostHog as useWebPostHog } from 'posthog-js/react';
import { heapLog, heapAddUserProperties } from '@utilities/web-logging';

import { POSTHOG_DOWN_EVENT } from './config';

export const usePostHog = () => {
  const posthog = useWebPostHog();
  const [featureFlagsAvailable, setFeatureFlagsAvailable] = useState(false);
  const posthogDownLoggedRef = useRef(false);

  const logPostHogDown = () => {
    if (posthogDownLoggedRef.current) return;
    posthogDownLoggedRef.current = true;
    try {
      heapLog(POSTHOG_DOWN_EVENT, { reason: 'posthog_error' });
    } catch {
      // Ignore Heap errors
    }
  };

  const capture = (eventName: string, properties: Record<string, any> = {}) => {
    try {
      heapLog(eventName, {
        ...properties,
        customEventName: eventName,
      } as Record<string, string | number>);
      posthog?.capture(eventName, {
        ...properties,
        customEventName: eventName,
      });
    } catch {
      logPostHogDown();
      // Do not error out if logging or PostHog is down
    }
  };

  const identify = (userId: string, properties?: Record<string, any>) => {
    try {
      posthog?.identify(userId, properties);
    } catch {
      logPostHogDown();
      // Do not error out if PostHog is down
    }
  };

  const alias = (alias: string, original?: string) => {
    try {
      posthog?.alias(alias, original);
    } catch {
      logPostHogDown();
      // Do not error out if PostHog is down
    }
  };

  const isFeatureEnabled = (flag: string) => {
    if (!posthog || !featureFlagsAvailable) {
      return false;
    }
    try {
      const isEnabled = posthog.isFeatureEnabled(flag);
      if (typeof isEnabled === 'boolean' || isEnabled) {
        heapAddUserProperties({
          [flag]: isEnabled.toString(),
        });
        heapLog(flag, {
          activeVariant: isEnabled.toString(),
          vendor: 'posthog',
        });
      }
      return isEnabled ?? false;
    } catch {
      logPostHogDown();
      return false;
    }
  };

  const getFeatureFlagPayload = <T,>(
    flag: string
  ): {
    payload: T | undefined;
    enabled: boolean;
    activeVariant: string | boolean | undefined;
  } => {
    if (!posthog || !featureFlagsAvailable) {
      return { payload: undefined, enabled: false, activeVariant: undefined };
    }
    try {
      const payload = posthog.getFeatureFlagPayload(flag) as T | undefined;
      const enabled = posthog.isFeatureEnabled(flag) ?? false;
      const activeVariant = posthog.getFeatureFlag(flag) ?? undefined;

      heapAddUserProperties({
        [flag]: enabled.toString(),
        [`${flag}-details`]: JSON.stringify(payload, null, 2) as string,
      });
      heapLog(flag, {
        activeVariant: activeVariant as string,
        vendor: 'posthog',
      });

      return { payload, enabled, activeVariant };
    } catch {
      logPostHogDown();
      return { payload: undefined, enabled: false, activeVariant: undefined };
    }
  };

  const getFeatureFlagActiveVariant = (flag: string) => {
    if (!posthog || !featureFlagsAvailable) {
      return undefined;
    }
    try {
      const variant = posthog.getFeatureFlag(flag);
      if (typeof variant === 'boolean' || variant) {
        heapAddUserProperties({
          [flag]: variant as string,
        });
        heapLog(flag, {
          activeVariant: variant as string,
          vendor: 'posthog',
        });
      }
      return variant as string | undefined;
    } catch {
      logPostHogDown();
      return undefined;
    }
  };

  const subscribers = useRef<Array<(...args: any[]) => void>>([]);
  const subscribeToUpdates = (cb: (...args: any[]) => void) => {
    subscribers.current.push(cb);

    return () => {
      subscribers.current = subscribers.current.filter((s) => s !== cb);
    };
  };

  const setProperties = (value: Record<string, any>, flag?: string) => {
    return new Promise((res) => {
      try {
        posthog?.setPersonProperties(value);
        posthog?.reloadFeatureFlags();
        if (flag) {
          const unsubscribe = subscribeToUpdates(() => {
            unsubscribe();
            res(getFeatureFlagActiveVariant(flag));
          });
        } else {
          res(true);
        }
      } catch {
        logPostHogDown();
        res(undefined);
      }
    });
  };

  const reloadFeatureFlags = () => {
    try {
      posthog?.reloadFeatureFlags();
    } catch {
      logPostHogDown();
      // Do not error out if PostHog is down
    }
  };

  const resetPostHog = () => {
    try {
      posthog?.reset();
    } catch {
      logPostHogDown();
      // Do not error out if PostHog is down
    }
  };

  useEffect(() => {
    if (!posthog) {
      return;
    }

    let isMounted = true;
    const unsubscribe = posthog.onFeatureFlags((...args: any[]) => {
      if (!args[2]?.errorsLoading && isMounted) {
        setFeatureFlagsAvailable(true);
      }
      return subscribers.current.forEach((s) => s(...args));
    });

    return () => {
      isMounted = false;
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [posthog]);

  return useMemo(() => {

    return {
      posthog,
      alias,
      capture,
      featureFlagsAvailable,
      getFeatureFlagActiveVariant,
      getFeatureFlagPayload,
      identify,
      isFeatureEnabled,
      setProperties,
      subscribeToUpdates,
      reloadFeatureFlags,
      resetPostHog,
    };
  }, [posthog, featureFlagsAvailable]);
};
