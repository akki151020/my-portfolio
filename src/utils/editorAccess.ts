export interface EditorHostOptions {
  hostname?: string;
  isDev?: boolean;
}

export interface StudioRequestOptions {
  host?: string;
  origin?: string;
  referer?: string;
  isProd?: boolean;
}

function extractHostname(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('://')) {
      return new URL(trimmed).hostname.toLowerCase();
    }
  } catch {
    // Fall back to host:port splitting
  }
  return trimmed.split(':')[0].split('/')[0].trim().toLowerCase();
}

/**
 * Determines whether interactive site editing is unlocked.
 * Editing works ONLY inside this AI Studio Build dev workspace
 * (Vite dev mode on localhost or ais-dev-* hosts) and is completely
 * disabled on shared preview links (ais-pre-*) and deployed builds.
 */
export function isStudioEditingAllowed(options?: EditorHostOptions): boolean {
  const isDev =
    options?.isDev ??
    (typeof import.meta !== 'undefined' &&
      Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV));

  if (!isDev) {
    return false;
  }

  const rawHost =
    options?.hostname !== undefined
      ? options.hostname
      : typeof window !== 'undefined'
        ? window.location.hostname
        : '';

  const hostname = extractHostname(rawHost);

  if (!hostname) {
    return false;
  }

  if (hostname.startsWith('ais-pre-')) {
    return false;
  }

  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname.startsWith('ais-dev-')
  );
}

/**
 * Server-side guard for /api/site-data writes so shared previews (ais-pre-*)
 * or production deployments cannot mutate studio content over the network.
 */
export function isStudioWriteRequestAllowed(options: StudioRequestOptions): boolean {
  if (options.isProd) {
    return false;
  }

  const candidates = [options.host, options.origin, options.referer]
    .map(extractHostname)
    .filter(Boolean);

  if (candidates.some((h) => h.startsWith('ais-pre-'))) {
    return false;
  }

  const primaryHost = extractHostname(options.host) || candidates[0] || '';
  if (!primaryHost) {
    return false;
  }

  return (
    primaryHost === 'localhost' ||
    primaryHost === '127.0.0.1' ||
    primaryHost === '0.0.0.0' ||
    primaryHost.startsWith('ais-dev-')
  );
}
