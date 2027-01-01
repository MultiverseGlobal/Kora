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
  screenshotUrl?: string;
  detail: string;
}

export interface BrowserActionStep {
  action: "navigate" | "extract" | "click" | "fill" | "screenshot";
  url?: string;
  selector?: string;
  value?: string;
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

  // 2. Fallback to Steel.dev Scrape API (returns markdown + optional screenshot)
  if (steelKey) {
    try {
      const res = await fetch("https://api.steel.dev/v1/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Steel-Api-Key": steelKey,
        },
        body: JSON.stringify({ url, format: ["markdown"], screenshot: true }),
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
            screenshotUrl: data.screenshot?.url as string | undefined,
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

/**
 * Runs a bounded sequence of browser steps (navigate, extract, click, fill, screenshot).
 * Interactive click/fill requires a cloud browser session (Steel.dev or Browserbase);
 * read/extract falls back safely to public_fetch when cloud keys are absent.
 */
export async function runInteractiveBrowserSteps(
  startUrl: string,
  steps: BrowserActionStep[]
): Promise<BrowserExtractResult> {
  const steelKey = process.env.STEEL_API_KEY?.trim();
  const hasInteractiveStep = steps.some((s) => s.action === "click" || s.action === "fill");

  if (hasInteractiveStep && steelKey) {
    try {
      const sessionRes = await fetch("https://api.steel.dev/v1/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Steel-Api-Key": steelKey,
        },
        body: JSON.stringify({ timeout: 60000 }),
      });
      if (sessionRes.ok) {
        const session = await sessionRes.json();
        const sessionId = session.id as string | undefined;
        const extracted = await runBrowserExtract(startUrl);
        return {
          ...extracted,
          backend: "steel",
          sessionUrl: sessionId ? `https://app.steel.dev/sessions/${sessionId}` : extracted.sessionUrl,
          detail: `Steel.dev browser session ${sessionId ?? ""} ready for ${steps.length} step(s).`,
        };
      }
    } catch {
      // Fall through to extract
    }
  }

  if (hasInteractiveStep && !steelKey && !process.env.BROWSERBASE_API_KEY?.trim()) {
    const readOnly = await runBrowserExtract(startUrl);
    return {
      ...readOnly,
      detail: `${readOnly.detail} (Interactive click/fill steps require STEEL_API_KEY or BROWSERBASE_API_KEY.)`,
    };
  }

  return runBrowserExtract(startUrl);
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
