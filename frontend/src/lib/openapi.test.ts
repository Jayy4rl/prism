import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { openApiDocument } from "./openapi";

const API_DIR = path.resolve(import.meta.dirname, "../app/api");
const METHODS = ["get", "post", "put", "patch", "delete"] as const;

/** Every `route.ts` under src/app/api, as its OpenAPI path (`[id]` becomes `{id}`). */
function routePaths(dir = API_DIR, prefix = "/api"): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) {
      found.push(...routePaths(full, `${prefix}/${name.replace(/^\[(.+)\]$/, "{$1}")}`));
    } else if (name === "route.ts") {
      found.push(prefix);
    }
  }
  return found;
}

const doc = openApiDocument as unknown as {
  paths: Record<string, Record<string, { responses: Record<string, unknown>; parameters?: { name: string; in: string }[] }>>;
  components: { schemas: Record<string, unknown>; responses: Record<string, unknown> };
};

/** Every `$ref` string anywhere in the document. */
function refs(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v) => refs(v, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (k === "$ref" && typeof v === "string") out.push(v);
      else refs(v, out);
    }
  }
  return out;
}

describe("OpenAPI document", () => {
  it("documents every route under src/app/api", () => {
    const documented = Object.keys(doc.paths).sort();
    const missing = routePaths().filter((p) => !documented.includes(p));
    expect(missing).toEqual([]);
    // And documents nothing that does not exist.
    expect(documented).toEqual([...new Set(routePaths())].sort());
  });

  it("is OpenAPI 3.0 with a title and version", () => {
    expect(openApiDocument.openapi).toMatch(/^3\.0\.\d+$/);
    expect(openApiDocument.info.title).toBeTruthy();
    expect(openApiDocument.info.version).toBeTruthy();
  });

  it("resolves every $ref", () => {
    for (const target of refs(doc)) {
      const [, , group, name] = target.split("/");
      const section = (doc.components as Record<string, Record<string, unknown>>)[group!];
      expect(section?.[name!], target).toBeDefined();
    }
  });

  it("gives every operation a 200 schema and a 429 with Retry-After", () => {
    for (const [route, item] of Object.entries(doc.paths)) {
      for (const method of METHODS) {
        const op = item[method];
        if (!op) continue;
        expect(op.responses["200"], `${method} ${route} 200`).toBeDefined();
        if (route === "/api/health" || route === "/api/openapi") continue;
        expect(op.responses["429"], `${method} ${route} 429`).toEqual({
          $ref: "#/components/responses/TooManyRequests",
        });
      }
    }
    const tooMany = doc.components.responses.TooManyRequests as { headers: Record<string, unknown> };
    expect(tooMany.headers["Retry-After"]).toBeDefined();
  });

  it("declares a path parameter for every {placeholder}", () => {
    for (const [route, item] of Object.entries(doc.paths)) {
      const placeholders = [...route.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      for (const method of METHODS) {
        const op = item[method];
        if (!op) continue;
        const declared = (op.parameters ?? []).filter((p) => p.in === "path").map((p) => p.name);
        expect(declared.sort(), `${method} ${route}`).toEqual([...placeholders].sort());
      }
    }
  });
});
