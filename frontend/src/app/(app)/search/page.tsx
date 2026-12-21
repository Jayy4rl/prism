import { redirect } from "next/navigation";
import SearchBar from "@/components/SearchBar";
import { config } from "@/lib/config";
import { isFederationAddress, resolveFederationAddress } from "@/lib/federation";
import { resolveSearchRoute } from "@/lib/search";

interface Props {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: Props) {
  const query = ((await searchParams).q ?? "").trim();
  let federationError: string | null = null;

  if (query) {
    const route = resolveSearchRoute(query, config.networkPassphrase);
    // Only redirect if the route is not /search itself (avoid infinite loop)
    if (route && !route.startsWith("/search")) redirect(route);

    // `name*domain` is resolved on the server through the domain's federation server (SEP-2).
    if (isFederationAddress(query)) {
      const result = await resolveFederationAddress(query);
      if (result.ok) redirect(`/account/${result.accountId}`);
      federationError = result.message;
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Search</h1>
      <SearchBar initialValue={query} />
      {query && (
        <p
          role={federationError ? "alert" : undefined}
          className="text-prism-muted mt-6 text-sm"
        >
          {federationError ??
            `No match for "${query}". Try a transaction hash, a contract ID (starts with C), an account address (starts with G), a federation address (name*example.com), or a ledger sequence number.`}
        </p>
      )}
    </div>
  );
}
