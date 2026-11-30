import type * as SentryType from '@sentry/react';

let sentryInstance: typeof SentryType | null = null;

export async function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;

  try {
    const Sentry = await import('@sentry/react');
    sentryInstance = Sentry;
    Sentry.init({
      dsn,
      environment: import.meta.env.MODE,
      tracesSampleRate: 0.1,
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1.0,
      integrations: [
        Sentry.browserTracingIntegration(),
        Sentry.replayIntegration(),
      ],
    });
  } catch (e) {
    console.warn('[Sentry] init skipped:', e);
  }
}

export function captureSentryError(
  error: unknown,
  context: string,
  metadata?: Record<string, any>
) {
  if (!sentryInstance) return;
  if (error instanceof Error) {
    sentryInstance.captureException(error, { extra: { context, ...metadata } });
  } else {
    const msg = String(error);
    sentryInstance.captureMessage(`[${context}] ${msg}`, { extra: metadata });
  }
}
