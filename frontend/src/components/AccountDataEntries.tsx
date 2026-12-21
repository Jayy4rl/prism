import type { AccountDataEntry } from "@/types";

/** An account's `manage_data` entries. */
export default function AccountDataEntries({
  entries,
}: {
  entries: AccountDataEntry[];
}) {
  return (
    <>
      <h2 className="text-lg font-semibold mb-3">Data Entries</h2>
      <div className="rounded-xl border border-prism-border overflow-hidden mb-8">
        <table className="w-full text-sm">
          <thead className="bg-prism-surface border-b border-prism-border">
            <tr>
              <th className="text-left px-4 py-3 text-prism-muted font-medium">
                Name
              </th>
              <th className="text-left px-4 py-3 text-prism-muted font-medium">
                Value
              </th>
              <th className="text-right px-4 py-3 text-prism-muted font-medium">
                Encoding
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr
                key={entry.name}
                className="border-b border-prism-border last:border-0"
              >
                <td className="px-4 py-3 font-mono text-xs break-all">
                  {entry.name}
                </td>
                <td className="px-4 py-3 font-mono text-xs break-all whitespace-pre-wrap">
                  {entry.value}
                </td>
                <td className="px-4 py-3 text-right text-xs">
                  {entry.encoding}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
