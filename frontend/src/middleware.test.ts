import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "./middleware";

const call = (path: string, method = "GET") =>
  middleware(new NextRequest(`http://localhost${path}`, { method }));

describe("CORS on the public API (#493)", () => {
  it("sends Access-Control-Allow-Origin: * on GET /api/ledger/1", () => {
    const res = call("/api/ledger/1");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(res.headers.get("Access-Control-Expose-Headers")).toBe("Retry-After");
  });

  it("answers a preflight request with 204 and the allowed methods", () => {
    const res = call("/api/ledger/1", "OPTIONS");
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(res.headers.get("Access-Control-Allow-Methods")).toBe("GET, HEAD, OPTIONS");
  });

  it("leaves simulate same-origin", () => {
    const id = `C${"A".repeat(55)}`;
    const post = call(`/api/contract/${id}/simulate`, "POST");
    expect(post.headers.get("Access-Control-Allow-Origin")).toBeNull();
    const preflight = call(`/api/contract/${id}/simulate`, "OPTIONS");
    expect(preflight.status).not.toBe(204);
    expect(preflight.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("does not add CORS headers to pages", () => {
    expect(call("/account/G").headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});
