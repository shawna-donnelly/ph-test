const qa = {
  apiKey: process.env.EXPO_PUBLIC_POSTHOG_API_KEY ?? '',
  host: process.env.EXPO_PUBLIC_POSTHOG_HOST ?? '',
};


export const getConfig = (hostname: string, isNative: boolean = false) => {
  let config: { apiKey: string; host: string };

    config = qa;

  return config;
};

export const webOptions = {
  api_host: getConfig(
    typeof window !== 'undefined' ? window.location?.hostname ?? '' : ''
  ).host,
  disable_web_experiments: false,
  capture_pageview: true,
  capture_pageleave: false,
  session_recording: {
    maskAllInputs: true,
    maskTextSelector: '*',
    maskTextFn: (text, element) => {
      if (element?.dataset['phUnmask'] === 'true') {
        return text;
      }
      return '*'.repeat(text.trim().length);
    },
  },
};

export const nativeOptions = {
  host: getConfig('', true).host,
  enableSessionReplay: true,
  capturePageView: true,
  sessionReplayConfig: {
    // Whether text and text input fields are masked. Default is true.
    // Password inputs are always masked regardless
    maskAllImages: false,
    maskAllTextInputs: true,
    // captureLog: true,
    captureNetworkTelemetry: true,
    androidDebouncerDelayMs: 1000,
    iOSdebouncerDelayMs: 1000,
  },
};

export const FLAGS_LOAD_TIMEOUT_MS = 250;

export const POSTHOG_DOWN_EVENT = 'POSTHOG_IS_DOWN';
