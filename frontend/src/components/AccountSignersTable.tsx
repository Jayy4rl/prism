import Link from "next/link";
import { signerAccountId, signerTypeLabel } from "@/lib/format";
import type { Signer } from "@/types";

/** An account's signers. Only ed25519 signers are accounts, so only they link. */
export default function AccountSignersTable({ signers }: { signers: Signer[] }) {
  return (
    <>
      <h2 className="text-lg font-semibold mb-3">Signers</h2>
      <div className="rounded-xl border border-prism-border overflow-hidden mb-8">
        <table className="w-full text-sm">
          <thead className="bg-prism-surface border-b border-prism-border">
            <tr>
              <th className="text-left px-4 py-3 text-prism-muted font-medium">
                Key
              </th>
              <th className="text-left px-4 py-3 text-prism-muted font-medium">
                Type
              </th>
              <th className="text-right px-4 py-3 text-prism-muted font-medium">
                Weight
              </th>
            </tr>
          </thead>
          <tbody>
            {signers.map((signer, i) => {
              const accountId = signerAccountId(signer);
              return (
                <tr
                  key={i}
                  className="border-b border-prism-border last:border-0"
                >
                  <td className="px-4 py-3 font-mono text-xs break-all">
                    {accountId ? (
                      <Link
                        href={`/account/${accountId}`}
                        className="text-prism-accent hover:underline"
                      >
                        {signer.key}
                      </Link>
                    ) : (
                      signer.key
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {signerTypeLabel(signer.type)}
                  </td>
                  <td className="px-4 py-3 text-right">{signer.weight}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
