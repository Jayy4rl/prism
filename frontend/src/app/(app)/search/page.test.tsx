import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/components/SearchBar", () => ({ default: () => null }));

import SearchPage from "./page";
import { SEARCH_FORMATS } from "@/lib/search";

describe("/search no-match message (#487)", () => {
  it("lists every supported format with an example", () => {
    const html = renderToStaticMarkup(SearchPage({ searchParams: { q: "zzz" } }));
    for (const label of [
      "Transaction hash",
      "Contract ID",
      "Account address",
      "Muxed account address",
      "Ledger sequence",
      "Native asset",
      "Issued asset",
    ]) {
      expect(html).toContain(label);
    }
    for (const { example } of SEARCH_FORMATS) expect(html).toContain(example);
  });
});
