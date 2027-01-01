export function isAIConfigured(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()
  );
}

interface JsonCompletionOptions {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}

/**
 * Supports Google Gemini (GEMINI_API_KEY — free tier via Google AI Studio)
 * or OpenAI (OPENAI_API_KEY). Returns parsed JSON.
 */
export async function completeJson<T>({
  systemPrompt,
  userPrompt,
  temperature = 0.2,
}: JsonCompletionOptions): Promise<T> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const configured = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
    const candidates = Array.from(
      new Set([
        configured,
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
        "gemini-2.0-flash-lite",
      ])
    );

    let lastStatus = 0;
    let lastErrText = "Unknown error";

    for (const model of candidates) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return JSON.parse(text) as T;
        }
        lastErrText = "Gemini API returned empty response.";
        continue;
      }

      lastStatus = res.status;
      lastErrText = await res.text().catch(() => "Unknown error");
      // Only retry next model on 404 (retired/unavailable model)
      if (res.status !== 404) {
        break;
      }
    }

    if (!process.env.OPENAI_API_KEY?.trim()) {
      throw new Error(`Gemini API error (${lastStatus}): ${lastErrText}`);
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (!openaiKey) {
    throw new Error("Neither GEMINI_API_KEY nor OPENAI_API_KEY is configured.");
  }

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${openaiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Unknown error");
    throw new Error(`OpenAI API error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenAI API returned empty response.");
  }

  return JSON.parse(content) as T;
}
