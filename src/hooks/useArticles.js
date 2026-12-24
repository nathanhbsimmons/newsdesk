import { useState, useEffect, useMemo, useRef } from "react";
import { load, save } from "./storage.js";

const KEY = "nd-articles";
const MAX_PER_SOURCE = 25;
const STALE_MS = 30 * 60_000;
const LOAD_TIMEOUT_MS = 60_000;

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
  const [loading, setLoading]     = useState(null); // source ids; null until the first load starts
  const requested = useRef(new Map());              // source id -> URL already fetched
  const newest    = useRef(new Map());              // source id -> its most recent request
  const startedAt = useRef(0);
  const okAt      = useRef(0);
  const fetching = loading === null || sources.some(s => loading.includes(s.id));

  const fetchFeeds = (list, options) => {
    if (list.length > 0) startedAt.current = Date.now();
    setLoading(prev => [...new Set([...(prev ?? []), ...list.map(s => s.id)])]);
    list.forEach(async (src) => {
      const request = Symbol();
      newest.current.set(src.id, request);
      let status = "error";
      try {
        const r = await fetch(`/api/feed?url=${encodeURIComponent(src.url)}`, options);
        const d = await r.json();
        if (d.status === "ok") {
          const fresh = (d.items || []).map(item => toArticle(src, item));
          setStored(prev => mergeSource(prev, src.id, fresh));
          okAt.current = Date.now();
          status = "ok";
        }
      } catch {}
      if (newest.current.get(src.id) !== request) return; // a later refresh is still running
      setSrcStatus(p => ({ ...p, [src.id]: status }));
      setLoading(prev => prev.filter(id => id !== src.id));
    });
  };

  // Only sources that are new or have a new URL: receiving the synced list or
  // reordering it must not fetch everything again.
  useEffect(() => {
    const missing = sources.filter(s => requested.current.get(s.id) !== s.url);
    requested.current = new Map(sources.map(s => [s.id, s.url]));
    fetchFeeds(missing);
  }, [sources]);

  // Skips the browser cache that /api/feed allows.
  const refresh = () => fetchFeeds(sources, { cache: "reload" });

  // iOS keeps a home-screen app in memory for hours, so catch up on return.
  const catchUp = useRef();
  catchUp.current = () => {
    // A load this old was cut off when iOS suspended the app.
    const running = fetching && Date.now() - startedAt.current < LOAD_TIMEOUT_MS;
    if (!running && Date.now() - okAt.current >= STALE_MS) refresh();
  };
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") catchUp.current(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // Articles from removed sources go away with the source.
  const articles = useMemo(() => {
    const ids = new Set(sources.map(s => s.id));
    return stored.filter(a => ids.has(a.sourceId));
  }, [stored, sources]);

  useEffect(() => { if (!fetching) save(KEY, articles); }, [articles, fetching]);

  return { articles, srcStatus, fetching, refresh };
}
