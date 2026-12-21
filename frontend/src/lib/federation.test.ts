import { describe, expect, it, vi } from "vitest";
import { StrKey } from "@stellar/stellar-sdk";
import {
  federationServerFromToml,
  isFederationAddress,
  resolveFederationAddress,
} from "./federation";

const ACCOUNT = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 9));
const TOML = 'VERSION="2.0.0"\nFEDERATION_SERVER="https://fed.example.com/federation"\n';

function mockFetch(routes: Record<string, () => Response | Promise<Response>>) {
  return vi.fn(async (url: string) => {
    const key = Object.keys(routes).find((k) => url.startsWith(k));
    if (!key) throw new Error(`unexpected fetch ${url}`);
    return routes[key]!();
  }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

describe("isFederationAddress", () => {
  it("accepts name*domain", () => {
    expect(isFederationAddress("alice*example.com")).toBe(true);
    expect(isFederationAddress(" bob.smith*Sub.Example.org ")).toBe(true);
  });
  it("rejects everything else", () => {
    for (const bad of ["alice", "*example.com", "alice*", "a*b*example.com", "alice*localhost", "alice*1.2.3", "a b*example.com", "a@b*example.com"]) {
      expect(isFederationAddress(bad), bad).toBe(false);
    }
  });
});

describe("federationServerFromToml", () => {
  it("reads the server", () => {
    expect(federationServerFromToml(TOML)).toBe("https://fed.example.com/federation");
    expect(federationServerFromToml("# FEDERATION_SERVER=\"x\"\n")).toBeNull();
  });
});

describe("resolveFederationAddress (#486)", () => {
  it("resolves through the stellar.toml and the federation server", async () => {
    const fetchImpl = mockFetch({
      "https://example.com/.well-known/stellar.toml": () => new Response(TOML),
      "https://fed.example.com/federation": () =>
        new Response(JSON.stringify({ account_id: ACCOUNT, memo_type: "id", memo: 42 })),
    });
    const result = await resolveFederationAddress("alice*example.com", fetchImpl);
    expect(result).toEqual({ ok: true, accountId: ACCOUNT, memo: "42", memoType: "id" });
    const lookup = new URL(String(fetchImpl.mock.calls[1]![0]));
    expect(lookup.searchParams.get("q")).toBe("alice*example.com");
    expect(lookup.searchParams.get("type")).toBe("name");
  });

  it("reports a missing stellar.toml", async () => {
    const fetchImpl = mockFetch({
      "https://example.com/": () => new Response("no", { status: 404 }),
    });
    const result = await resolveFederationAddress("alice*example.com", fetchImpl);
    expect(result).toMatchObject({ ok: false });
    expect(!result.ok && result.message).toContain("no stellar.toml");
  });

  it("reports an unknown name", async () => {
    const fetchImpl = mockFetch({
      "https://example.com/": () => new Response(TOML),
      "https://fed.example.com/": () => new Response("{}", { status: 404 }),
    });
    const result = await resolveFederationAddress("ghost*example.com", fetchImpl);
    expect(!result.ok && result.message).toContain('no account named "ghost"');
  });

  it("rejects an invalid account in the answer", async () => {
    const fetchImpl = mockFetch({
      "https://example.com/": () => new Response(TOML),
      "https://fed.example.com/": () => new Response(JSON.stringify({ account_id: "nope" })),
    });
    expect((await resolveFederationAddress("alice*example.com", fetchImpl)).ok).toBe(false);
  });

  it("refuses a federation server that is not public HTTPS", async () => {
    for (const server of ["http://fed.example.com/f", "https://127.0.0.1/f", "https://localhost/f", "https://10.0.0.1/f"]) {
      const fetchImpl = mockFetch({
        "https://example.com/": () => new Response(`FEDERATION_SERVER="${server}"`),
      });
      const result = await resolveFederationAddress("alice*example.com", fetchImpl);
      expect(result.ok, server).toBe(false);
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    }
  });

  it("gives a clear message when the lookup times out", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new DOMException("timed out", "TimeoutError");
    }) as unknown as typeof fetch;
    const result = await resolveFederationAddress("alice*example.com", fetchImpl, 10);
    expect(!result.ok && result.message).toContain("timed out");
  });
});
