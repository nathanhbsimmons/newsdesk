import { useState, useMemo } from "react";
import { useStoredState } from "./storage.js";

// api/digest.js reads this many articles and this much of each excerpt.
const DIGEST_ARTICLES = 60;
const DIGEST_EXCERPT  = 120;
const MAX_SAVED_SUMMARIES = 100;

const postJson = async (url, body) => {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
};

const reviveSummaries = (saved) =>
  Object.fromEntries(Object.entries(saved).filter(([, s]) => typeof s?.text === "string"));

const reviveDigest = ({ createdAt, picks }) => {
  const usable = picks.filter(p => p?.article?.id);
  return usable.length > 0 ? { createdAt, picks: usable } : null;
};

// Article summaries and the Top 5 digest. Both are saved on this device, so
// they survive iOS closing the app.
export function useAI(showNotice) {
  const [saved, setSaved]                 = useStoredState("nd-summaries", {}, reviveSummaries); // id -> { text, at }
  const [summarizing, setSummarizing]     = useState({});
  const [summaryErrors, setSummaryErrors] = useState({});
  const [digest, setDigest]               = useStoredState("nd-digest", null, reviveDigest);
  const [digestFailed, setDigestFailed]   = useState(false);
  const [digestLoading, setDigestLoading] = useState(false);

  const summaries = useMemo(
    () => Object.fromEntries(Object.entries(saved).map(([id, s]) => [id, s.text])), [saved]);

  const saveSummary = (id, text) => setSaved(prev => Object.fromEntries(
    Object.entries({ ...prev, [id]: { text, at: Date.now() } })
      .sort((a, b) => b[1].at - a[1].at)
      .slice(0, MAX_SAVED_SUMMARIES)));

  const summarize = async ({ id, title, content, link }) => {
    setSummarizing(p => ({ ...p, [id]: true }));
    setSummaryErrors(p => ({ ...p, [id]: undefined }));
    try {
      const data = await postJson("/api/summarize", { title, content, link });
      if (data.summary) saveSummary(id, data.summary);
      else setSummaryErrors(p => ({ ...p, [id]: data.error || "Failed to summarize." }));
    } catch {
      setSummaryErrors(p => ({ ...p, [id]: "Summary unavailable." }));
    } finally {
      setSummarizing(p => ({ ...p, [id]: false }));
    }
  };

  const runDigest = async (articles, preferences) => {
    setDigestLoading(true);
    let picks = [];
    try {
      const data = await postJson("/api/digest", {
        articles: articles.slice(0, DIGEST_ARTICLES).map(({ title, sourceName, excerpt }) =>
          ({ title, sourceName, excerpt: (excerpt || "").slice(0, DIGEST_EXCERPT) })),
        preferences,
      });
      picks = (data.picks ?? [])
        .map(p => ({ ...p, article: articles[p.index - 1] }))
        .filter(p => p.article);
    } catch {}
    // A failed or empty reply keeps the digest you already have.
    if (picks.length > 0) setDigest({ createdAt: Date.now(), picks });
    else if (digest) showNotice("Couldn't update digest");
    else setDigestFailed(true);
    setDigestLoading(false);
  };

  return {
    summaries, summarizing, summaryErrors, summarize,
    digest: digest?.picks ?? (digestFailed ? [] : null), // [] means the first attempt failed
    digestCreatedAt: digest?.createdAt ?? null,
    digestLoading, runDigest,
  };
}
