interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function askGemini(prompt: string, json = false): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const thinkingLevel = process.env.GEMINI_THINKING_LEVEL;
  const models = [process.env.GEMINI_MODEL, process.env.GEMINI_FALLBACK_MODEL].filter(
    Boolean
  ) as string[];

  if (!apiKey || models.length === 0) {
    throw new Error("GEMINI_API_KEY or GEMINI_MODEL is missing in .env");
  }

  for (const model of models) {
    const generationConfig: Record<string, unknown> = {};
    if (json) generationConfig.responseMimeType = "application/json";
    if (thinkingLevel) generationConfig.thinkingConfig = { thinkingLevel };

    for (let attempt = 1; attempt <= 2; attempt++) {
      let retry = false;
      const started = Date.now();

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig,
            }),
            signal: AbortSignal.timeout(30000),
          }
        );

        if (res.ok) {
          console.log(`Gemini ${model} answered in ${Date.now() - started} ms`);
          const data = (await res.json()) as GeminiResponse;
          return data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
        }

        console.error(
          `Gemini error (${model}, status ${res.status}, ${Date.now() - started} ms):`,
          await res.text()
        );
        retry = res.status === 503 || res.status === 429;
      } catch (err) {
        console.error(`Gemini request to ${model} failed after ${Date.now() - started} ms:`, err);
      }

      if (!retry) break;
      await sleep(1000);
    }
  }

  throw new Error("AI request failed");
}