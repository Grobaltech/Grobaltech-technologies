/**
 * Browser error capture with batching, deduplication and rate limiting.
 * Configure a same-origin endpoint or a trusted reporting adapter before
 * calling initErrorCapture(). No Next.js API route is assumed.
 */
export interface CapturedError {
  message: string;
  stack?: string;
  url: string;
  componentStack?: string;
  timestamp: number;
}
export interface ErrorReporterOptions {
  endpoint?: string;
  send?: (payload: { errors: CapturedError[]; userAgent: string; browserInfo: Record<string, unknown> }) => Promise<void>;
  batchDelayMs?: number;
  maxReportsPerMinute?: number;
}
let options: Required<Pick<ErrorReporterOptions,'batchDelayMs'|'maxReportsPerMinute'>> & ErrorReporterOptions = {
  batchDelayMs: 2000, maxReportsPerMinute: 10,
};
let errorBatch: CapturedError[] = [];
let batchTimer: ReturnType<typeof setTimeout> | null = null;
let reportCount = 0;
let lastReportMinute = 0;
const seenFingerprints = new Set<string>();
const MAX_FINGERPRINTS = 500;
let initialized = false;

export function configureErrorReporter(next: ErrorReporterOptions): void {
  options = { ...options, ...next };
}
function fingerprint(message: string, stack?: string): string {
  const firstLine = stack?.split('\\n').find(line => line.trim().startsWith('at '))?.trim() || '';
  return `${message}::${firstLine}`;
}
function shouldReport(): boolean {
  const minute = Math.floor(Date.now() / 60000);
  if (minute !== lastReportMinute) { lastReportMinute = minute; reportCount = 0; }
  if (reportCount >= options.maxReportsPerMinute) return false;
  reportCount++;
  return true;
}
function queueError(error: CapturedError): void {
  const key = fingerprint(error.message, error.stack);
  if (seenFingerprints.has(key)) return;
  if (seenFingerprints.size >= MAX_FINGERPRINTS) seenFingerprints.clear();
  seenFingerprints.add(key);
  if (!shouldReport()) return;
  errorBatch.push(error);
  if (!batchTimer) batchTimer = setTimeout(() => { void flushBatch(); }, options.batchDelayMs);
}
async function flushBatch(): Promise<void> {
  batchTimer = null;
  if (!errorBatch.length || typeof window === 'undefined' || typeof navigator === 'undefined') return;
  const batch = errorBatch.splice(0);
  const payload = {
    errors: batch,
    userAgent: navigator.userAgent,
    browserInfo: {
      language: navigator.language,
      platform: navigator.platform,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
    },
  };
  try {
    if (options.send) await options.send(payload);
    else if (options.endpoint) {
      await fetch(options.endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), keepalive: true,
      });
    } else {
      // No endpoint configured: retain no sensitive error payload in storage.
      console.warn('[BusinessSuite ErrorReporter] No reporting endpoint configured; batch discarded.');
    }
  } catch {
    // Reporting must never create a second error loop.
  }
}
export function reportError(error: Error, componentStack?: string): void {
  queueError({
    message: error.message, stack: error.stack,
    url: typeof window !== 'undefined' ? window.location.href : '',
    componentStack, timestamp: Date.now(),
  });
}
export function initErrorCapture(): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;
  const previousOnError = window.onerror;
  window.onerror = (message, source, line, column, error) => {
    queueError({
      message: typeof message === 'string' ? message : 'Unknown error',
      stack: error?.stack || `at ${source}:${line}:${column}`,
      url: window.location.href, timestamp: Date.now(),
    });
    if (typeof previousOnError === 'function') return previousOnError(message, source, line, column, error);
    return false;
  };
  window.addEventListener('unhandledrejection', event => {
    const reason = event.reason;
    queueError({
      message: reason instanceof Error ? reason.message : String(reason),
      stack: reason instanceof Error ? reason.stack : undefined,
      url: window.location.href, timestamp: Date.now(),
    });
  });
  window.addEventListener('pagehide', () => { if (errorBatch.length) void flushBatch(); });
}
