import { withAuth } from "../server/auth.js";

// Used when DIGEST_PROFILE is unset. Personal details belong in that variable,
// never here: this repository is public.
const DEFAULT_PROFILE = "An experienced software engineer who follows AI, developer tools, web development and startups.";

export async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { articles, preferences } = req.body ?? {};
  if (!Array.isArray(articles) || articles.length === 0) {
    return res.status(400).json({ error: "Missing articles array" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "ANTHROPIC_API_KEY not configured" });
  }

  const list = articles
    .slice(0, 60)
    .map((a, i) => `${i + 1}. [${a.sourceName}] ${a.title} — ${a.excerpt?.slice(0, 120) ?? ""}`)
    .join("\n");

  const systemPrompt = `You are a personal content curator. Your job is to evaluate a list of RSS articles and return the top 5 most relevant and interesting ones for the person you're curating for — not the most popular, not the most recent, but the ones most likely to make them stop scrolling and actually read.

## Who you're curating for

${process.env.DIGEST_PROFILE || DEFAULT_PROFILE}

## How to score articles

Prioritize articles that are:
1. Substantive and written for smart, experienced practitioners — not beginner explainers or surface-level takes
2. About something actively relevant to the reader's work or projects right now
3. About one of the reader's personal interests, where the piece goes deep
4. Surprising, counterintuitive, or nuanced — pieces that challenge conventional thinking
5. Timely but not just "trending" — news you'd actually act on or think about, not just noise

Deprioritize:
- Generic "AI will change everything" hot takes with no engineering depth
- Mainstream tech business news you'd see everywhere (FAANG earnings, obvious product announcements)
- Beginner tutorials or 101-level content
- Pure SEO content farms`;

  const likedLines    = (preferences?.liked    ?? []).slice(0, 25).map(a => `- "${a.title}" (${a.sourceName})`).join("\n");
  const dislikedLines = (preferences?.disliked ?? []).slice(0, 25).map(a => `- "${a.title}" (${a.sourceName})`).join("\n");

  const prefSection = likedLines || dislikedLines ? `

## Your recent signals
${likedLines    ? `\nArticles you've liked recently:\n${likedLines}`    : ""}
${dislikedLines ? `\nArticles you've disliked recently:\n${dislikedLines}` : ""}

Use these as calibration: find more articles that match the pattern of what you liked, and avoid recommending articles that resemble what you disliked.` : "";

  const userPrompt = `From the articles below, pick the 5 that are most likely to make you stop and actually read them.${prefSection}

Return ONLY a JSON array of exactly 5 objects — no prose, no markdown fences:
[{"index": <1-based number from the list>, "reason": "<1-2 sentences on what the piece covers, then one sentence on specifically why you'd care about it>"}]

Articles:
${list}`;

  try {
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1200,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: data.error?.message ?? "Anthropic error" });
    }

    const raw = data.content?.find((b) => b.type === "text")?.text ?? "[]";
    const match = raw.match(/\[[\s\S]*\]/);
    const picks = match ? JSON.parse(match[0]) : [];

    return res.json({ picks });
  } catch (err) {
    return res.status(500).json({ error: err.message ?? "Internal error" });
  }
}

export default withAuth(handler);
