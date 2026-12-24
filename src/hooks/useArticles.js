import { useState, useEffect, useMemo, useRef } from "react";
import { load, save } from "./storage.js";

const KEY = "nd-articles";
const MAX_PER_SOURCE = 25;

const newestFirst = (a, b) => new Date(b.pubDate) - new Date(a.pubDate);

// /api/feed sends plain text that is already cut to length.
const toArticle = (src, item) => ({
  id:          `${src.id}::${item.guid || item.link}`,
  sourceId:    src.id,
  sourceName:  src.name,
  sourceColor: src.color,
  title:       item.title,
  link:        item.link,
  excerpt:     (item.description || "").slice(0, 700),
  content:     item.description || "",
  pubDate:     item.pubDate,
});

// Adds one source's fetched articles, keeping its newest MAX_PER_SOURCE.
function mergeSource(articles, sourceId, fresh) {
  const own = new Map(articles.filter(a => a.sourceId === sourceId).map(a => [a.id, a]));
  fresh.forEach(a => own.set(a.id, a));
  const kept = [...own.values()].sort(newestFirst).slice(0, MAX_PER_SOURCE);
  return [...articles.filter(a => a.sourceId !== sourceId), ...kept].sort(newestFirst);
}

// Articles for the given sources. Each feed is added as it arrives, so one slow
// feed does not hold up the rest.
export function useArticles(sources) {
  const [stored, setStored]       = useState(() => load(KEY, []));
  const [srcStatus, setSrcStatus] = useState({});
  const [pending, setPending]     = useState(null); // null until the first load starts
  const requested = useRef(new Map());              // source id -> URL already fetched
  const fetching = pending !== 0;

  const fetchFeeds = (list, options) => {
    setPending(n => (n ?? 0) + list.length);
    list.forEach(async (src) => {
      let status = "error";
      try {
        const r = await fetch(`/api/feed?url=${encodeURIComponent(src.url)}`, options);
        const d = await r.json();
        if (d.status === "ok") {
          const fresh = (d.items || []).map(item => toArticle(src, item));
          setStored(prev => mergeSource(prev, src.id, fresh));
          status = "ok";
        }
      } catch {}
      setSrcStatus(p => ({ ...p, [src.id]: status }));
      setPending(n => n - 1);
    });
  };

  // Only sources that are new or have a new URL: receiving the synced list or
  // reordering it must not fetch everything again.
  useEffect(() => {
    const missing = sources.filter(s => requested.current.get(s.id) !== s.url);
    requested.current = new Map(sources.map(s => [s.id, s.url]));
    fetchFeeds(missing);
  }, [sources]);

  // Refreshing by hand skips the browser cache that /api/feed allows.
  const refresh = () => fetchFeeds(sources, { cache: "reload" });

  // Articles from removed sources go away with the source.
  const articles = useMemo(() => {
    const ids = new Set(sources.map(s => s.id));
    return stored.filter(a => ids.has(a.sourceId));
  }, [stored, sources]);

  useEffect(() => { if (!fetching) save(KEY, articles); }, [articles, fetching]);

  return { articles, srcStatus, fetching, refresh };
}
