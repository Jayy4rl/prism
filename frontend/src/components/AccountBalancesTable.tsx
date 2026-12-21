import Link from "next/link";
import { balanceLabel, liabilitiesLabel } from "@/lib/format";
import type { AccountBalance } from "@/types";

/** An account's balances, with the open-offer liabilities that reduce what can be spent. */
export default function AccountBalancesTable({
  balances,
}: {
  balances: AccountBalance[];
}) {
  return (
    <>
      <h2 className="text-lg font-semibold mb-3">Balances</h2>
      <div className="rounded-xl border border-prism-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-prism-surface border-b border-prism-border">
            <tr>
              <th className="text-left px-4 py-3 text-prism-muted font-medium">
                Asset
              </th>
              <th className="text-right px-4 py-3 text-prism-muted font-medium">
                Balance
              </th>
              <th className="text-right px-4 py-3 text-prism-muted font-medium">
                Liabilities
              </th>
              <th className="text-right px-4 py-3 text-prism-muted font-medium">
                Limit
              </th>
              <th className="text-center px-4 py-3 text-prism-muted font-medium">
                Authorized
              </th>
            </tr>
          </thead>
          <tbody>
            {balances.map((b, i) => (
              <tr
                key={i}
                className="border-b border-prism-border last:border-0"
              >
                <td className="px-4 py-3 font-mono text-xs">
                  {b.assetIssuer ? (
                    <Link
                      href={`/account/${b.assetIssuer}`}
                      className="text-prism-accent hover:underline break-all"
                    >
                      {balanceLabel(b)}
                    </Link>
                  ) : (
                    balanceLabel(b)
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs">
                  {b.balance}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs">
                  {liabilitiesLabel(b) ?? "—"}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs">
                  {b.limit ?? "—"}
                </td>
                <td className="px-4 py-3 text-center text-xs">
                  {b.isAuthorized !== undefined
                    ? b.isAuthorized
                      ? "✓"
                      : "✗"
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
