export function isAIConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

interface JsonCompletionOptions {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}

/**
 * Minimal, dependency-free OpenAI Responses/Chat Completions JSON helper.
 * Requires OPENAI_API_KEY in environment.
 */
export async function completeJson<T>({
  systemPrompt,
  userPrompt,
  temperature = 0.2,
}: JsonCompletionOptions): Promise<T> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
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
    throw new Error(`AI provider error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("AI provider returned empty response.");
  }

  return JSON.parse(content) as T;
}
