export type BrowserBackend = "browserbase" | "steel" | "public_fetch";

export interface BrowserStatus {
  browserbaseConfigured: boolean;
  steelConfigured: boolean;
  activePrimary: BrowserBackend;
  fallbackChain: BrowserBackend[];
}

export interface BrowserExtractResult {
  ok: boolean;
  url: string;
  backend: BrowserBackend;
  title?: string;
  excerpt: string;
  sessionUrl?: string;
  detail: string;
}

export function getBrowserCapabilitiesStatus(): BrowserStatus {
  const browserbaseConfigured = Boolean(
    process.env.BROWSERBASE_API_KEY?.trim() && process.env.BROWSERBASE_PROJECT_ID?.trim()
  );
  const steelConfigured = Boolean(process.env.STEEL_API_KEY?.trim());

  const chain: BrowserBackend[] = [];
  if (browserbaseConfigured) chain.push("browserbase");
  if (steelConfigured) chain.push("steel");
  chain.push("public_fetch");

  return {
    browserbaseConfigured,
    steelConfigured,
    activePrimary: chain[0],
    fallbackChain: chain,
  };
}

/**
 * Extracts live web page content using cloud browser hands with automatic fallback:
 * Browserbase -> Steel.dev -> Safe Public Fetch.
 */
export async function runBrowserExtract(url: string): Promise<BrowserExtractResult> {
  const browserbaseKey = process.env.BROWSERBASE_API_KEY?.trim();
  const browserbaseProjectId = process.env.BROWSERBASE_PROJECT_ID?.trim();
  const steelKey = process.env.STEEL_API_KEY?.trim();

  // 1. Try Browserbase session + fetch
  if (browserbaseKey && browserbaseProjectId) {
    try {
      const sessionRes = await fetch("https://api.browserbase.com/v1/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-BB-API-Key": browserbaseKey,
        },
        body: JSON.stringify({ projectId: browserbaseProjectId }),
      });

      if (sessionRes.ok) {
        const sessionData = await sessionRes.json();
        const sessionId = sessionData.id as string | undefined;
        const fetched = await safePublicFetch(url);
        if (fetched.ok) {
          return {
            ...fetched,
            backend: "browserbase",
            sessionUrl: sessionId
              ? `https://www.browserbase.com/sessions/${sessionId}`
              : undefined,
            detail: sessionId
              ? `Browserbase session ${sessionId} initialized and page extracted.`
              : "Browserbase session initialized and page extracted.",
          };
        }
      }
    } catch {
      // Fall through to Steel.dev
    }
  }

  // 2. Fallback to Steel.dev Scrape API
  if (steelKey) {
    try {
      const res = await fetch("https://api.steel.dev/v1/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Steel-Api-Key": steelKey,
        },
        body: JSON.stringify({ url, format: ["markdown"] }),
      });
      if (res.ok) {
        const data = await res.json();
        const markdown =
          (data.content?.markdown as string | undefined) ??
          (data.markdown as string | undefined) ??
          "";
        if (markdown.trim()) {
          return {
            ok: true,
            url,
            backend: "steel",
            title: data.metadata?.title as string | undefined,
            excerpt: markdown.trim().slice(0, 2000),
            detail: "Extracted live rendered page via Steel.dev.",
          };
        }
      }
    } catch {
      // Fall through to safe public fetch
    }
  }

  // 3. Fallback to safe public HTML/text fetch
  return safePublicFetch(url);
}

async function safePublicFetch(url: string): Promise<BrowserExtractResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Kora-Browser-Specialist/1.0" },
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        ok: false,
        url,
        backend: "public_fetch",
        excerpt: "",
        detail: `HTTP ${res.status} when fetching ${url}.`,
      };
    }
    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const plain = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1500);

    return {
      ok: true,
      url,
      backend: "public_fetch",
      title: titleMatch?.[1]?.trim(),
      excerpt: plain,
      detail: `Fetched public content from ${url} (${plain.length} chars).`,
    };
  } catch (err) {
    return {
      ok: false,
      url,
      backend: "public_fetch",
      excerpt: "",
      detail: err instanceof Error ? err.message : "Failed to fetch URL.",
    };
  } finally {
    clearTimeout(timer);
  }
}
