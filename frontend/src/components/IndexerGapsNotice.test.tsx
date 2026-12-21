import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import IndexerGapsNotice from "./IndexerGapsNotice";
import type { IndexedGap } from "@/lib/indexed-db";

describe("IndexerGapsNotice", () => {
  it("renders a notice for each skipped ledger range", () => {
    const gaps: IndexedGap[] = [
      {
        fromLedger: 100,
        toLedger: 200,
        reason: "RPC retention window passed",
        createdAt: "2026-11-21T09:00:00Z",
      },
      {
        fromLedger: 300,
        toLedger: 305,
        reason: "indexer restart",
        createdAt: "2026-11-21T10:00:00Z",
      },
    ];
    const html = renderToStaticMarkup(
      createElement(IndexerGapsNotice, { gaps })
    );

    expect(html).toContain(
      "No data for ledgers 100–200: RPC retention window passed"
    );
    expect(html).toContain("No data for ledgers 300–305: indexer restart");
  });

  it("renders nothing when there are no gaps", () => {
    expect(
      renderToStaticMarkup(createElement(IndexerGapsNotice, { gaps: [] }))
    ).toBe("");
  });

  it("collapses 50 gaps to a summary and the five most recent ranges", () => {
    const gaps: IndexedGap[] = Array.from({ length: 50 }, (_, i) => ({
      fromLedger: i * 100,
      toLedger: i * 100 + 9,
      reason: "indexer restart",
      createdAt: "2026-11-21T10:00:00Z",
    }));
    const html = renderToStaticMarkup(
      createElement(IndexerGapsNotice, { gaps })
    );

    expect(html).toContain("skipped 50 ranges (500 ledgers missing)");
    expect(html.match(/<li/g)).toHaveLength(5);
    expect(html).toContain("No data for ledgers 4900–4909");
    expect(html).not.toContain("No data for ledgers 4400–4409");
    expect(html).toContain("Show all 50 ranges");
  });
});
