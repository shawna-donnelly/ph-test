import { useEffect, useMemo, useRef, useState } from 'react';
import { PostHogMaskView, usePostHog as useNativePostHog } from 'posthog-react-native';
import { POSTHOG_DOWN_EVENT } from './config';

export const usePostHog = () => {
  const posthog = useNativePostHog();
  const [featureFlagsAvailable, setFeatureFlagsAvailable] =
    useState<boolean>(false);

  // Track which flags we've already logged to prevent flooding calls to heap with the same data in android, specifically.
  const loggedFlags = useRef<Record<string, string | boolean>>({});
  const posthogDownLoggedRef = useRef(false);



  const _isEnableSessionReplay = (fn: () => boolean) => {
    try {
      posthog._isEnableSessionReplay = fn;
    } catch {
      // Do not error out if PostHog is down
    }
  };

  const capture = (eventName: string, properties: Record<string, any> = {}) => {
    try {
      posthog?.capture(eventName, {
        ...properties,
        customEventName: eventName,
      });
    } catch {
      // Do not error out if logging or PostHog is down
    }
  };

  const identify = (userId: string, properties?: Record<string, any>) => {
    try {
      posthog?.identify(userId, properties);
    } catch {
      // Do not error out if PostHog is down
    }
  };

  const alias = (alias: string) => {
    try {
      posthog?.alias(alias);
    } catch {
      // Do not error out if PostHog is down
    }
  };
  const isFeatureEnabled = (flag: string) => {
    if (!posthog || !featureFlagsAvailable) {
      return false;
    }
    try {
      const isEnabled = posthog.isFeatureEnabled(flag);

      // Only log if this is the first time or the value changed
      if (typeof isEnabled === 'boolean' || isEnabled) {
        const previousValue = loggedFlags.current[flag];
        const currentValue = isEnabled.toString();

        if (previousValue !== currentValue) {
          loggedFlags.current[flag] = currentValue;
        }
      }
      return isEnabled ?? false;
    } catch {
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

      // Only log if this is the first time or the value changed
      const previousValue = loggedFlags.current[`${flag}-payload`];
      const currentValue = enabled.toString();

      if (previousValue !== currentValue) {
        loggedFlags.current[`${flag}-payload`] = currentValue;

      }

      return { payload, enabled, activeVariant };
    } catch {
      return { payload: undefined, enabled: false, activeVariant: undefined };
    }
  };

  const getFeatureFlagActiveVariant = (flag: string) => {
    if (!posthog || !featureFlagsAvailable) {
      return undefined;
    }
    try {
      const variant = posthog.getFeatureFlag(flag);

      // Only log if this is the first time or the variant changed
      if (typeof variant === 'boolean' || variant) {
        const previousVariant = loggedFlags.current[`${flag}-variant`];
        const currentVariant = variant as string;

        if (previousVariant !== currentVariant) {
          loggedFlags.current[`${flag}-variant`] = currentVariant;

        }
      }
      return variant as string | undefined;
    } catch {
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
        posthog?.setPersonPropertiesForFlags(value);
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
        res(undefined);
      }
    });
  };

  const resetPostHog = () => {
    // Clear the logged flags cache on reset
    loggedFlags.current = {};
    try {
      posthog?.reset();
    } catch {
      // Do not error out if PostHog is down
    }
  };

  const reloadFeatureFlags = () => {
    // Clear the logged flags cache so we log the new values
    loggedFlags.current = {};
    try {
      posthog?.reloadFeatureFlags();
    } catch {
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

    posthog
      .ready()
      .then(() => {
        if (isMounted) {
          setFeatureFlagsAvailable((prev) => prev || true);
        }
      })
      .catch(() => {
        // onFeatureFlags callback handles state updates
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
      _isEnableSessionReplay,
      alias,
      capture,
      featureFlagsAvailable,
      getFeatureFlagActiveVariant,
      getFeatureFlagPayload,
      identify,
      isFeatureEnabled,
      reloadFeatureFlags,
      resetPostHog,
      setProperties,
      subscribeToUpdates,
      PostHogMaskView: PostHogMaskView as any,
    };
  }, [posthog, featureFlagsAvailable]);
};
