import { useState } from "react";

// api/digest.js reads this many articles and this much of each excerpt.
const DIGEST_ARTICLES = 60;
const DIGEST_EXCERPT  = 120;

const postJson = async (url, body) => {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
};

// Article summaries and the Top 5 digest.
export function useAI() {
  const [summaries, setSummaries]         = useState({});
  const [summarizing, setSummarizing]     = useState({});
  const [summaryErrors, setSummaryErrors] = useState({});
  const [digest, setDigest]               = useState(null);
  const [digestLoading, setDigestLoading] = useState(false);

  const summarize = async ({ id, title, content, link }) => {
    setSummarizing(p => ({ ...p, [id]: true }));
    setSummaryErrors(p => ({ ...p, [id]: undefined }));
    try {
      const data = await postJson("/api/summarize", { title, content, link });
      if (data.summary) setSummaries(p => ({ ...p, [id]: data.summary }));
      else setSummaryErrors(p => ({ ...p, [id]: data.error || "Failed to summarize." }));
    } catch {
      setSummaryErrors(p => ({ ...p, [id]: "Summary unavailable." }));
    } finally {
      setSummarizing(p => ({ ...p, [id]: false }));
    }
  };

  const runDigest = async (articles, preferences) => {
    if (articles.length === 0) return;
    setDigestLoading(true);
    setDigest(null);
    try {
      const data = await postJson("/api/digest", {
        articles: articles.slice(0, DIGEST_ARTICLES).map(({ title, sourceName, excerpt }) =>
          ({ title, sourceName, excerpt: (excerpt || "").slice(0, DIGEST_EXCERPT) })),
        preferences,
      });
      setDigest((data.picks ?? [])
        .map(p => ({ ...p, article: articles[p.index - 1] }))
        .filter(p => p.article));
    } catch {
      setDigest([]);
    } finally {
      setDigestLoading(false);
    }
  };

  return { summaries, summarizing, summaryErrors, summarize, digest, digestLoading, runDigest };
}
