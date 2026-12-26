/**
 * Shared Multiplayer & REST API Server URL Resolution.
 * - Normalizes http(s):// -> ws(s):// for Colyseus WebSocket clients
 * - Automatically derives the matching HTTP(S) base URL for REST calls
 * - Upgrades ws:// -> wss:// when served over HTTPS (non-localhost)
 * - Flags live HTTPS deployments missing `VITE_MULTIPLAYER_SERVER_URL`
 */

const rawEnvUrl = (import.meta.env.VITE_MULTIPLAYER_SERVER_URL ?? '').trim();

const isBrowser = typeof window !== 'undefined';
const isHttpsPage = isBrowser && window.location.protocol === 'https:';
const pageHost = isBrowser && window.location.hostname ? window.location.hostname : '127.0.0.1';
const isLocalHost =
  pageHost === 'localhost' || pageHost === '127.0.0.1' || pageHost === '::1';

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

function normalizeToWsUrl(input: string): string {
  let clean = stripTrailingSlash(input);
  if (/^https:\/\//i.test(clean)) clean = clean.replace(/^https:\/\//i, 'wss://');
  else if (/^http:\/\//i.test(clean)) clean = clean.replace(/^http:\/\//i, 'ws://');
  else if (!/^wss?:\/\//i.test(clean)) {
    clean = `${isHttpsPage ? 'wss' : 'ws'}://${clean}`;
  }
  if (isHttpsPage && /^ws:\/\//i.test(clean) && !/ws:\/\/(localhost|127\.0\.0\.1)/i.test(clean)) {
    clean = clean.replace(/^ws:\/\//i, 'wss://');
  }
  return clean;
}

/** True when deployed on a public HTTPS site with no multiplayer server env var configured. */
export const IS_MULTIPLAYER_UNCONFIGURED = isHttpsPage && !isLocalHost && rawEnvUrl.length === 0;

export const MULTIPLAYER_WS_URL = rawEnvUrl
  ? normalizeToWsUrl(rawEnvUrl)
  : `${isHttpsPage && !isLocalHost ? 'wss' : 'ws'}://${pageHost}:2567`;

export const MULTIPLAYER_HTTP_URL = MULTIPLAYER_WS_URL
  .replace(/^wss:\/\//i, 'https://')
  .replace(/^ws:\/\//i, 'http://');

export type ServerHealthState = 'checking' | 'online' | 'offline' | 'unconfigured';

export interface ServerHealthResult {
  state: ServerHealthState;
  latencyMs?: number;
  message?: string;
}

export async function checkServerHealth(timeoutMs = 4500): Promise<ServerHealthResult> {
  if (IS_MULTIPLAYER_UNCONFIGURED) {
    return {
      state: 'unconfigured',
      message:
        'Online multiplayer server is not configured for this website yet (set VITE_MULTIPLAYER_SERVER_URL=wss://<server-host>). Local play & Campaign work normally.',
    };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(`${MULTIPLAYER_HTTP_URL}/health`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        state: 'offline',
        message: `Multiplayer server returned HTTP ${res.status}.`,
      };
    }
    return {
      state: 'online',
      latencyMs: Math.max(1, Date.now() - start),
    };
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    return {
      state: 'offline',
      message: aborted
        ? `Multiplayer server at ${MULTIPLAYER_HTTP_URL} timed out.`
        : `Multiplayer server at ${MULTIPLAYER_HTTP_URL} is unreachable.`,
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s.`));
    }, ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function formatMultiplayerError(err: unknown, actionLabel: string): string {
  if (IS_MULTIPLAYER_UNCONFIGURED) {
    return 'Online multiplayer server is not configured on this live site yet (VITE_MULTIPLAYER_SERVER_URL missing). Use Solo Range / Campaign here, or run locally with the Colyseus server on port 2567.';
  }

  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : typeof (err as { message?: unknown })?.message === 'string'
          ? String((err as { message: unknown }).message)
          : '';
  const lower = raw.toLowerCase();

  if (lower.includes('already connected')) {
    return 'You are already connected to this room from another tab or device. Use an incognito window or second device to test with 2 players.';
  }
  if (lower.includes('match already started')) {
    return 'That match has already started. Try joining or creating a new room.';
  }
  if (lower.includes('full') || lower.includes('locked') || lower.includes('maxclients')) {
    return 'That room is currently full.';
  }
  if (lower.includes('timed out') || lower.includes('abort')) {
    return `${actionLabel} timed out. Check that the multiplayer server (${MULTIPLAYER_WS_URL}) is running and try again.`;
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('econnrefused') ||
    lower.includes('websocket') ||
    lower.includes('close code') ||
    lower.includes('abnormal') ||
    lower.includes('connection')
  ) {
    return `Multiplayer server unavailable at ${MULTIPLAYER_WS_URL}. Ensure the Colyseus backend is running and reachable.`;
  }
  if (lower.includes('security') || lower.includes('mixed')) {
    return 'Blocked insecure WebSocket (ws://) on an HTTPS page. Configure VITE_MULTIPLAYER_SERVER_URL with wss://.';
  }
  return raw ? `${actionLabel}: ${raw}` : `${actionLabel}.`;
}
