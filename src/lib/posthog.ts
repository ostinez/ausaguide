import type { PostHog } from 'posthog-js';

let posthogInstance: PostHog | null = null;

export async function initPostHog() {
  try {
    const apiKey = import.meta.env.VITE_POSTHOG_KEY;
    const host = import.meta.env.VITE_POSTHOG_HOST;

    if (apiKey && host) {
      const { default: posthog } = await import('posthog-js');
      posthog.init(apiKey, {
        api_host: host,
        capture_pageview: false,
      });
      posthogInstance = posthog;
    }
  } catch (e) {
    console.warn("[PostHog] init skipped:", e);
  }
}

export function trackEvent(eventName: string, properties?: Record<string, any>) {
  try {
    posthogInstance?.capture(eventName, properties);
  } catch (_) {
    // safe fallback
  }
}

export function identifyUser(userId: string, traits?: Record<string, any>) {
  try {
    posthogInstance?.identify(userId, traits);
  } catch (_) {
    // safe fallback
  }
}
