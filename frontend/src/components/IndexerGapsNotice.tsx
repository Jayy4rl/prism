"use client";

import { useState } from "react";
import type { IndexedGap } from "@/lib/indexed-db";

interface Props {
  /** Ledger ranges the indexer skipped; an empty list renders nothing. */
  gaps: IndexedGap[];
}

/** How many of the most recent ranges are listed before expanding. */
const COLLAPSED_COUNT = 5;

/** Ledgers covered by at least one gap, so overlapping ranges count once. */
export function missingLedgerCount(gaps: IndexedGap[]): number {
  let total = 0;
  let coveredTo = -Infinity;
  for (const gap of [...gaps].sort((a, b) => a.fromLedger - b.fromLedger)) {
    const from = Math.max(gap.fromLedger, coveredTo + 1);
    if (gap.toLedger >= from) total += gap.toLedger - from + 1;
    coveredTo = Math.max(coveredTo, gap.toLedger);
  }
  return total;
}

/**
 * Warning shown above indexer-backed history lists. Indexed history has holes
 * when the indexer skipped ledgers, so presenting it as complete would be
 * misleading. A long list is collapsed to the most recent ranges. Renders no
 * markup at all when there are no gaps.
 */
export default function IndexerGapsNotice({ gaps }: Props) {
  const [expanded, setExpanded] = useState(false);
  if (gaps.length === 0) return null;

  const collapsible = gaps.length > COLLAPSED_COUNT;
  const sorted = [...gaps].sort((a, b) => a.fromLedger - b.fromLedger);
  const shown =
    collapsible && !expanded ? sorted.slice(-COLLAPSED_COUNT) : sorted;
  const missing = missingLedgerCount(gaps);

  return (
    <div
      role="status"
      className="mb-6 rounded border border-prism-red bg-prism-red/10 px-4 py-3 text-sm text-prism-red"
    >
      <p className="font-semibold mb-1">
        {`Indexed history is incomplete — the indexer skipped ${gaps.length} ${
          gaps.length === 1 ? "range" : "ranges"
        } (${missing.toLocaleString("en-US")} ${
          missing === 1 ? "ledger" : "ledgers"
        } missing)${collapsible && !expanded ? `, most recent ${COLLAPSED_COUNT}` : ""}:`}
      </p>
      <ul className="list-disc list-inside space-y-0.5">
        {shown.map((gap) => (
          <li key={`${gap.fromLedger}-${gap.toLedger}`}>
            No data for ledgers {gap.fromLedger}–{gap.toLedger}: {gap.reason}
          </li>
        ))}
      </ul>
      {collapsible && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((e) => !e)}
          className="mt-2 font-medium underline"
        >
          {expanded ? "Show fewer" : `Show all ${gaps.length} ranges`}
        </button>
      )}
    </div>
  );
}
