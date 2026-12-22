// Broke & Due — Optional BYOK Live LLM Campus Crisis Generator (Gemini / Groq / OpenAI / Ollama)
// Pure browser-memory request: zero server proxy, zero key persistence.

export async function generateLiveLlmTwist({ endpoint, apiKey, model, gameState }, fetchImpl = globalThis.fetch) {
  const url = String(endpoint || 'https://api.groq.com/openai/v1/chat/completions').trim();
  if (!apiKey && !url.includes('localhost')) {
    throw new Error('Paste a free Groq / OpenAI / OpenRouter key or point to local Ollama.');
  }

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey.trim()}`;

  const prompt = `Player is surviving college finals week on a tight budget. Current state: Day ${gameState.day}, Wallet $${gameState.wallet.toFixed(2)}, Energy ${Math.round(gameState.energy)}%, Sanity ${Math.round(gameState.sanity)}%, Assignment ${Math.round(gameState.assignmentProgress)}% done, Current Zone: ${gameState.currentZoneId || 'Campus Quad'}.
Return ONLY valid JSON with keys: "headline" (<=42 chars, funny real student moment), "walletDelta" (integer -6 to +8), "energyDelta" (integer -12 to +14), "sanityDelta" (integer -10 to +14).`;

  const resp = await fetchImpl(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model || 'llama-3.1-8b-instant',
      temperature: 0.7,
      messages: [
        { role: 'system', content: 'You are an adaptive game director for a college survival game. Reply with compact JSON only.' },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!resp.ok) {
    const t = await resp.text();
    throw new Error(`LLM HTTP ${resp.status}: ${t.slice(0, 140)}`);
  }
  const data = await resp.json();
  const raw = data?.choices?.[0]?.message?.content || '';
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('LLM did not return parseable JSON event.');
  return JSON.parse(match[0]);
}
