import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StrKey } from "@stellar/stellar-sdk";

const { redirect } = vi.hoisted(() => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`NEXT_REDIRECT ${to}`);
  }),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/components/SearchBar", () => ({ default: () => null }));

import SearchPage from "./page";

const ACCOUNT = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 9));
const TOML = 'FEDERATION_SERVER="https://fed.example.com/federation"';
const search = (q: string) => SearchPage({ searchParams: Promise.resolve({ q }) });

beforeEach(() => redirect.mockClear());
afterEach(() => vi.unstubAllGlobals());

describe("/search federation addresses (#486)", () => {
  it("redirects name*domain to the account", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url.includes("stellar.toml")
          ? new Response(TOML)
          : new Response(JSON.stringify({ account_id: ACCOUNT }))
      )
    );
    await expect(search("alice*example.com")).rejects.toThrow(`NEXT_REDIRECT /account/${ACCOUNT}`);
    expect(redirect).toHaveBeenCalledWith(`/account/${ACCOUNT}`);
  });

  it("shows a clear message when the lookup fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    const html = renderToStaticMarkup(await search("alice*example.com"));
    expect(redirect).not.toHaveBeenCalled();
    expect(html).toContain("no stellar.toml");
  });
});
