import { isAccountId } from "./strkey-validation";

/**
 * Federation address lookup (SEP-2): `name*example.com` is resolved through
 * the domain's stellar.toml, which names a federation server, which maps the
 * name to an account. The query comes from a user, so the lookup runs on the
 * server with a timeout, a size cap and no redirects, and only talks to
 * public HTTPS hostnames.
 */

export const FEDERATION_TIMEOUT_MS = 5_000;
const MAX_BODY_BYTES = 100_000;

export type FederationResult =
  | { ok: true; accountId: string; memo?: string; memoType?: string }
  | { ok: false; message: string };

const NAME = /^[^*\s@/?#]{1,64}$/;
const HOSTNAME =
  /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

/** True for `name*domain` with a plausible domain. A real lookup still decides if it exists. */
export function isFederationAddress(value: string): boolean {
  const parts = value.trim().split("*");
  return parts.length === 2 && NAME.test(parts[0]!) && HOSTNAME.test(parts[1]!);
}

/** A hostname safe to fetch from the server: a dotted public name, never an IP literal or `localhost`. */
function isPublicHostname(host: string): boolean {
  const h = host.toLowerCase();
  return (
    HOSTNAME.test(h) &&
    !/^\d+(\.\d+){3}$/.test(h) &&
    !/\.(local|localhost|internal|lan|home|test|invalid)$/.test(h)
  );
}

async function readText(res: Response): Promise<string> {
  const text = await res.text();
  if (text.length > MAX_BODY_BYTES) throw new Error("response too large");
  return text;
}

/** FEDERATION_SERVER from a stellar.toml, or null. A line-based read is enough for this one key. */
export function federationServerFromToml(toml: string): string | null {
  for (const line of toml.split(/\r?\n/)) {
    const match = line.match(/^\s*FEDERATION_SERVER\s*=\s*(?:"([^"]*)"|'([^']*)')/);
    if (match) return (match[1] ?? match[2] ?? "").trim() || null;
  }
  return null;
}

export async function resolveFederationAddress(
  address: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = FEDERATION_TIMEOUT_MS
): Promise<FederationResult> {
  const trimmed = address.trim();
  if (!isFederationAddress(trimmed)) {
    return { ok: false, message: `"${trimmed}" is not a federation address.` };
  }
  const domain = trimmed.split("*")[1]!.toLowerCase();
  if (!isPublicHostname(domain)) {
    return { ok: false, message: `Can't look up federation addresses on ${domain}.` };
  }

  const get = (url: string, accept: string) =>
    fetchImpl(url, {
      signal: AbortSignal.timeout(timeoutMs),
      redirect: "error",
      headers: { Accept: accept },
    });

  try {
    const tomlRes = await get(`https://${domain}/.well-known/stellar.toml`, "text/plain");
    if (!tomlRes.ok) {
      return { ok: false, message: `${domain} has no stellar.toml (HTTP ${tomlRes.status}).` };
    }
    const server = federationServerFromToml(await readText(tomlRes));
    if (!server) {
      return { ok: false, message: `${domain} does not publish a federation server.` };
    }

    let serverUrl: URL;
    try {
      serverUrl = new URL(server);
    } catch {
      return { ok: false, message: `${domain} lists an invalid federation server.` };
    }
    if (serverUrl.protocol !== "https:" || !isPublicHostname(serverUrl.hostname)) {
      return { ok: false, message: `${domain} lists a federation server Prism won't contact.` };
    }
    serverUrl.searchParams.set("q", trimmed);
    serverUrl.searchParams.set("type", "name");

    const res = await get(serverUrl.toString(), "application/json");
    if (res.status === 404) {
      return { ok: false, message: `${domain} has no account named "${trimmed.split("*")[0]}".` };
    }
    if (!res.ok) {
      return { ok: false, message: `The federation server for ${domain} answered HTTP ${res.status}.` };
    }
    const body = JSON.parse(await readText(res)) as {
      account_id?: unknown;
      memo?: unknown;
      memo_type?: unknown;
    };
    if (typeof body.account_id !== "string" || !isAccountId(body.account_id)) {
      return { ok: false, message: `The federation server for ${domain} returned no valid account.` };
    }
    return {
      ok: true,
      accountId: body.account_id,
      memo: body.memo === undefined ? undefined : String(body.memo),
      memoType: typeof body.memo_type === "string" ? body.memo_type : undefined,
    };
  } catch (err) {
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      message: timedOut
        ? `Looking up ${domain} timed out. Try again in a moment.`
        : `Couldn't look up ${trimmed}: ${domain} could not be reached or answered badly.`,
    };
  }
}
