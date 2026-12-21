import { redirect } from "next/navigation";
import SearchBar from "@/components/SearchBar";
import { config } from "@/lib/config";
import { resolveSearchRoute, SEARCH_FORMATS } from "@/lib/search";

interface Props {
  searchParams: { q?: string };
}

export default function SearchPage({ searchParams }: Props) {
  const query = (searchParams.q ?? "").trim();

  if (query) {
    const route = resolveSearchRoute(query, config.networkPassphrase);
    // Only redirect if the route is not /search itself (avoid infinite loop)
    if (route && !route.startsWith("/search")) redirect(route);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Search</h1>
      <SearchBar initialValue={query} />
      {query && (
        <div className="text-prism-muted mt-6 text-sm">
          <p>No match for &quot;{query}&quot;. Try one of these:</p>
          <ul className="list-disc list-inside mt-2 space-y-0.5">
            {SEARCH_FORMATS.map((format) => (
              <li key={format.label}>
                {format.label}: <span className="font-mono">{format.example}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
