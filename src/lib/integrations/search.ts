export type SearchBackend = "tavily" | "serper" | "exa" | "public_reddit";

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: SearchBackend;
}

export function getSearchCapabilitiesStatus() {
  const tavilyConfigured = Boolean(process.env.TAVILY_API_KEY?.trim());
  const serperConfigured = Boolean(process.env.SERPER_API_KEY?.trim());
  const exaConfigured = Boolean(process.env.EXA_API_KEY?.trim());

  const chain: SearchBackend[] = [];
  if (tavilyConfigured) chain.push("tavily");
  if (serperConfigured) chain.push("serper");
  if (exaConfigured) chain.push("exa");
  chain.push("public_reddit");

  return {
    tavilyConfigured,
    serperConfigured,
    exaConfigured,
    activePrimary: chain[0],
    fallbackChain: chain,
  };
}

/**
 * Searches the live web & community discussions (agencies, automation patterns, alternatives)
 * with automatic fallback: Tavily -> Serper -> Exa -> Public Reddit/Community JSON.
 */
export async function searchLiveServiceMethods(
  query: string,
  maxResults = 4
): Promise<{ backend: SearchBackend; results: WebSearchResult[] }> {
  const tavilyKey = process.env.TAVILY_API_KEY?.trim();
  const serperKey = process.env.SERPER_API_KEY?.trim();
  const exaKey = process.env.EXA_API_KEY?.trim();

  // 1. Try Tavily (AI-ready search + snippets)
  if (tavilyKey) {
    try {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyKey,
          query,
          search_depth: "basic",
          max_results: maxResults,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          results?: { title?: string; url?: string; content?: string }[];
        };
        const results = (data.results ?? [])
          .filter((r) => r.url && r.title)
          .slice(0, maxResults)
          .map((r) => ({
            title: r.title!,
            url: r.url!,
            snippet: (r.content ?? "").slice(0, 450),
            source: "tavily" as const,
          }));
        if (results.length > 0) return { backend: "tavily", results };
      }
    } catch {
      // Fall through to Serper
    }
  }

  // 2. Fallback to Serper (Google Search JSON)
  if (serperKey) {
    try {
      const res = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": serperKey,
        },
        body: JSON.stringify({ q: query, num: maxResults }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          organic?: { title?: string; link?: string; snippet?: string }[];
        };
        const results = (data.organic ?? [])
          .filter((r) => r.link && r.title)
          .slice(0, maxResults)
          .map((r) => ({
            title: r.title!,
            url: r.link!,
            snippet: (r.snippet ?? "").slice(0, 450),
            source: "serper" as const,
          }));
        if (results.length > 0) return { backend: "serper", results };
      }
    } catch {
      // Fall through to Exa
    }
  }

  // 3. Fallback to Exa (Neural Search)
  if (exaKey) {
    try {
      const res = await fetch("https://api.exa.ai/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": exaKey,
        },
        body: JSON.stringify({
          query,
          numResults: maxResults,
          contents: { text: { maxCharacters: 450 } },
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          results?: { title?: string; url?: string; text?: string }[];
        };
        const results = (data.results ?? [])
          .filter((r) => r.url && r.title)
          .slice(0, maxResults)
          .map((r) => ({
            title: r.title!,
            url: r.url!,
            snippet: (r.text ?? "").slice(0, 450),
            source: "exa" as const,
          }));
        if (results.length > 0) return { backend: "exa", results };
      }
    } catch {
      // Fall through to zero-key community search
    }
  }

  // 4. Zero-key fallback: search real practitioner/agency discussions on Reddit JSON
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&limit=${maxResults}&sort=relevance`,
      {
        headers: { "User-Agent": "Kora-Service-Discovery/1.0" },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        data?: {
          children?: {
            data?: { title?: string; permalink?: string; selftext?: string; subreddit?: string };
          }[];
        };
      };
      const results = (data.data?.children ?? [])
        .map((c) => c.data)
        .filter((d): d is NonNullable<typeof d> => Boolean(d?.title && d?.permalink))
        .slice(0, maxResults)
        .map((d) => ({
          title: `${d.title} (r/${d.subreddit ?? "automation"})`,
          url: `https://www.reddit.com${d.permalink}`,
          snippet: (d.selftext ?? "").slice(0, 400) || "Community operator discussion.",
          source: "public_reddit" as const,
        }));
      if (results.length > 0) return { backend: "public_reddit", results };
    }
  } catch {
    // Non-fatal
  }

  return { backend: "public_reddit", results: [] };
}
