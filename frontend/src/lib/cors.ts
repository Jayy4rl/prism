/**
 * CORS for the public, read-only API (#493). Any origin may read GET
 * responses under /api. The simulate route stays same-origin: it runs a
 * request on the caller's behalf, so it is left out until that is decided.
 */

const SIMULATE_PATH = /^\/api\/contract\/[^/]+\/simulate\/?$/;

/** True for an /api path that browsers on other origins may call. */
export function isCorsEnabledPath(pathname: string): boolean {
  return pathname.startsWith("/api/") && !SIMULATE_PATH.test(pathname);
}

/** Headers for a response to a simple GET. */
export const CORS_RESPONSE_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  // Lets browser apps read the rate-limit hint on a 429.
  "Access-Control-Expose-Headers": "Retry-After",
};

/** Extra headers that answer a preflight (OPTIONS) request. */
export const CORS_PREFLIGHT_HEADERS: Record<string, string> = {
  ...CORS_RESPONSE_HEADERS,
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};
