import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AccountBalancesTable from "./AccountBalancesTable";
import AccountSignersTable from "./AccountSignersTable";
import type { AccountBalance, Signer } from "@/types";

const ISSUER = `G${"B".repeat(55)}`;
const SIGNER = `G${"C".repeat(55)}`;
const HASH_X = `X${"D".repeat(55)}`;

// An account with an open offer (liabilities) and a hash(x) signer.
const balances: AccountBalance[] = [
  {
    assetType: "native",
    balance: "100.0000000",
    liabilities: { buying: "0.0000000", selling: "25.5000000" },
  },
  {
    assetType: "credit_alphanum4",
    assetCode: "USDC",
    assetIssuer: ISSUER,
    balance: "5.0000000",
    limit: "1000.0000000",
    isAuthorized: true,
  },
];
const signers: Signer[] = [
  { key: SIGNER, weight: 1, type: "ed25519_public_key" },
  { key: HASH_X, weight: 2, type: "sha256_hash" },
  { key: `T${"E".repeat(55)}`, weight: 1, type: "preauth_tx" },
];

describe("AccountBalancesTable (#484)", () => {
  const html = renderToStaticMarkup(createElement(AccountBalancesTable, { balances }));

  it("shows buying and selling liabilities for a balance with an offer", () => {
    expect(html).toContain("Liabilities");
    expect(html).toContain("buying 0.0000000 · selling 25.5000000");
  });

  it("shows a dash when a balance has no liabilities", () => {
    expect(html).not.toContain("buying undefined");
    expect(html.match(/—/g)?.length).toBeGreaterThanOrEqual(2);
  });
});

describe("AccountSignersTable (#484)", () => {
  const html = renderToStaticMarkup(createElement(AccountSignersTable, { signers }));

  it("shows a type column with each signer's type", () => {
    expect(html).toContain("Type");
    expect(html).toContain("Account key (ed25519)");
    expect(html).toContain("hash(x)");
    expect(html).toContain("Pre-auth transaction");
  });

  it("links only ed25519 signers to their account", () => {
    expect(html).toContain(`href="/account/${SIGNER}"`);
    expect(html).not.toContain(`/account/${HASH_X}`);
    expect(html.match(/href="\/account\//g)).toHaveLength(1);
  });
});
