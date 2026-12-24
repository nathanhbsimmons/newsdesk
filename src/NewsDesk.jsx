import { useState, useEffect, useRef } from "react";
import { strip, ago, getDomain, shuffleArray, declusterBySource, hslToHex } from "./utils.js";
import { useVisibleArticles } from "./useVisibleArticles.js";
import MobileApp from "./MobileNewsDesk.jsx";

const HSL_RE = /^hsl\((\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)%,\s*(\d+(?:\.\d+)?)%\)$/i;

// Older custom sources stored their color as an hsl() string, which breaks
// the `${color}1a`-style alpha suffix used for badge/pill fills everywhere.
function migrateSourceColor(src) {
  const m = HSL_RE.exec(src.color || "");
  if (!m) return src;
  return { ...src, color: hslToHex(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])) };
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" && window.innerWidth <= 768
  );
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
}

const DEFAULT_SOURCES = [
  { id: "tldr",       name: "TLDR",             url: "https://tldr.tech/rss",                                color: "#4FC3F7" },
  { id: "platformer", name: "Platformer",        url: "https://www.platformer.news/feed",                     color: "#CE93D8" },
  { id: "404media",   name: "404 Media",         url: "https://www.404media.co/rss/",                         color: "#EF5350" },
  { id: "pragmatic",  name: "Pragmatic Eng.",    url: "https://newsletter.pragmaticengineer.com/feed",        color: "#FFA726" },
  { id: "techmeme",   name: "Techmeme",          url: "https://www.techmeme.com/feed.xml",                    color: "#66BB6A" },
  { id: "devto",      name: "Dev.to",            url: "https://dev.to/feed",                                  color: "#42A5F5" },
];

const K_DIS     = "nd-dismissed";
const K_SRC     = "nd-sources";
const K_ART     = "nd-articles";
const K_PREFS   = "nd-prefs";
const K_BLOCKED = "nd-blocked";
const K_SUMS    = "nd-summaries";
const K_DIGEST  = "nd-digest";

const MAX_SAVED_SUMMARIES = 100;
const STALE_MS = 30 * 60_000;
const LOAD_TIMEOUT_MS = 60_000;

const C = {
  bg:      "#0b0d12",
  surface: "#12151c",
  border:  "#1e2230",
  accent:  "#e8874b",
  muted:   "#4a5268",
  text:    "#c8cdd8",
  bright:  "#eef0f5",
  red:     "#e05252",
};

export default function NewsDesk() {
  const [sources, setSources]         = useState(DEFAULT_SOURCES);
  const [articles, setArticles]       = useState([]);
  const [dismissed, setDismissed]     = useState(new Set());
  const [blocked, setBlocked]         = useState(new Set());
  const [srcStatus, setSrcStatus]     = useState({});
  const [fetching, setFetching]       = useState(true);
  const [storageOk, setStorageOk]     = useState(false);
  const [activeSrc, setActiveSrc]     = useState(null);
  const [showDismissed, setShowDismissed] = useState(false);
  const [showBlocked, setShowBlocked]   = useState(false);
  const [showDigest, setShowDigest]   = useState(false);
  const [summaries, setSummaries]     = useState({});
  const [summarizing, setSummarizing] = useState({});
  const [summaryErrors, setSummaryErrors] = useState({});
  const [shuffledIds, setShuffledIds] = useState(null);
  const [sourcesVersion, setSourcesVersion] = useState(0);
  const [expandedId, setExpandedId]   = useState(null);
  const [showAdd, setShowAdd]         = useState(false);
  const [newName, setNewName]         = useState("");
  const [newUrl, setNewUrl]           = useState("");
  const [tick, setTick]               = useState(0);
  const [digest, setDigest]           = useState(null);
  const [digestCreatedAt, setDigestCreatedAt] = useState(null);
  const [digestLoading, setDigestLoading] = useState(false);
  const [prefs, setPrefs]             = useState({ liked: [], disliked: [] });
  const [dragSrcId, setDragSrcId]     = useState(null);
  const [dragOverId, setDragOverId]   = useState(null);
  const [notice, setNotice]           = useState(null);
  const noticeId = useRef(0);
  const feedLoad = useRef({ startedAt: 0, okAt: 0 }); // startedAt is 0 when idle
  const savedSummaries = useRef([]); // [id, { text, at }] pairs, newest first

  const showNotice = (message, onUndo) => setNotice({ id: ++noticeId.current, message, onUndo });
  // Uploading before a successful read could replace a list we never saw.
  const serverRead = useRef(false);

  const { visible, allSources, countFor } = useVisibleArticles({
    articles, dismissed, blocked, activeSrc, showDismissed, shuffledIds,
  });

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Bitter:ital,wght@0,600;1,400&family=Noto+Sans+Nabataean&display=swap";
    document.head.appendChild(link);
    const style = document.createElement("style");
    style.textContent = `
      * { box-sizing: border-box; margin: 0; padding: 0; }
      @keyframes spin { to { transform: rotate(360deg); } }
      @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
      ::-webkit-scrollbar { width: 4px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #1e2230; border-radius: 2px; }
      .nd-inp::placeholder { color: #4a5268; }
      @media (max-width: 768px) { .nd-inp::placeholder { color: #8a93a8; } }
      .nd-inp:focus { border-color: #e8874b !important; }
      .nd-inp { outline: none; }
    `;
    document.head.appendChild(style);
  }, []);

  useEffect(() => {
    try {
      const d = localStorage.getItem(K_DIS);
      if (d) setDismissed(new Set(JSON.parse(d)));
    } catch {}
    try {
      const b = localStorage.getItem(K_BLOCKED);
      if (b) setBlocked(new Set(JSON.parse(b)));
    } catch {}
    try {
      const s = localStorage.getItem(K_SRC);
      if (s) {
        const parsed = JSON.parse(s).map(migrateSourceColor);
        setSources(parsed);
        localStorage.setItem(K_SRC, JSON.stringify(parsed));
      }
    } catch {}
    try {
      const a = localStorage.getItem(K_ART);
      if (a) { setArticles(JSON.parse(a)); setFetching(false); }
    } catch {}
    try {
      const p = localStorage.getItem(K_PREFS);
      if (p) setPrefs(JSON.parse(p));
    } catch {}
    try {
      savedSummaries.current = Object.entries(JSON.parse(localStorage.getItem(K_SUMS)) ?? {})
        .filter(([, s]) => typeof s?.text === "string")
        .sort((a, b) => b[1].at - a[1].at);
      setSummaries(Object.fromEntries(savedSummaries.current.map(([id, s]) => [id, s.text])));
    } catch {}
    try {
      const saved = JSON.parse(localStorage.getItem(K_DIGEST));
      const picks = saved.picks.filter(p => p?.article?.id);
      if (picks.length > 0) {
        setDigest(picks);
        setDigestCreatedAt(saved.createdAt);
      }
    } catch {}
    setStorageOk(true);
  }, []);

  // Sync sources from server on load (cross-device persistence)
  useEffect(() => {
    if (!storageOk) return;
    fetch("/api/prefs")
      .then(r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))
      .then(d => {
        serverRead.current = true;
        if (!d.data) {
          // Server has no data yet — seed it from whatever is currently loaded
          // (handles sources that existed before sync was introduced)
          setSources(prev => {
            fetch("/api/prefs", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sources: prev }),
            }).catch(() => {});
            return prev;
          });
          return;
        }
        if (d.data.sources) {
          // Full source list from server wins — apply it directly
          const next = d.data.sources.map(migrateSourceColor);
          setSources(next);
          try { localStorage.setItem(K_SRC, JSON.stringify(next)); } catch {}
          syncSourcesRemote(next);
        } else if (d.data.sourceOrder) {
          // Legacy: only order saved — reorder local sources to match
          const order = d.data.sourceOrder;
          setSources(prev => {
            const map = new Map(prev.map(s => [s.id, s]));
            const ordered = order.filter(id => map.has(id)).map(id => map.get(id));
            const rest = prev.filter(s => !order.includes(s.id));
            const next = [...ordered, ...rest].map(migrateSourceColor);
            try { localStorage.setItem(K_SRC, JSON.stringify(next)); } catch {}
            return next;
          });
        }
      })
      .catch(() => {});
  }, [storageOk]);

  const syncSourcesRemote = (next) => {
    if (!serverRead.current) return;
    fetch("/api/prefs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sources: next }),
    }).catch(() => {});
  };

  useEffect(() => {
    if (!storageOk) return;
    let alive = true;
    let anyOk = false;
    feedLoad.current.startedAt = Date.now();
    setFetching(true);
    (async () => {
      const allFresh = [];
      await Promise.allSettled(sources.map(async (src) => {
        try {
          const r = await fetch(`/api/feed?url=${encodeURIComponent(src.url)}`);
          const d = await r.json();
          if (!alive) return;
          if (d.status === "ok") {
            anyOk = true;
            (d.items || []).forEach(item => allFresh.push({
              id:          `${src.id}::${item.guid || item.link}`,
              sourceId:    src.id,
              sourceName:  src.name,
              sourceColor: src.color,
              title:       strip(item.title),
              link:        item.link,
              excerpt:     strip(item.description).slice(0, 700),
              content:     strip(item.description).slice(0, 2500),
              pubDate:     item.pubDate,
            }));
            setSrcStatus(p => ({ ...p, [src.id]: "ok" }));
          } else {
            setSrcStatus(p => ({ ...p, [src.id]: "error" }));
          }
        } catch {
          if (!alive) return;
          setSrcStatus(p => ({ ...p, [src.id]: "error" }));
        }
      }));
      if (!alive) return;
      setArticles(prev => {
        const map = new Map(prev.map(a => [a.id, a]));
        allFresh.forEach(a => map.set(a.id, a));
        const bySource = new Map();
        for (const a of map.values()) {
          if (!bySource.has(a.sourceId)) bySource.set(a.sourceId, []);
          bySource.get(a.sourceId).push(a);
        }
        const merged = [];
        for (const bucket of bySource.values()) {
          bucket.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
          merged.push(...bucket.slice(0, 25));
        }
        merged.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
        try { localStorage.setItem(K_ART, JSON.stringify(merged)); } catch {}
        return merged;
      });
      feedLoad.current.startedAt = 0;
      if (anyOk) feedLoad.current.okAt = Date.now();
      setFetching(false);
    })();
    return () => { alive = false; };
  }, [sources, tick, storageOk]);

  // iOS keeps a home-screen app in memory for hours, so catch up on return.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const { startedAt, okAt } = feedLoad.current;
      // A load this old was cut off when iOS suspended the app.
      const running = Date.now() - startedAt < LOAD_TIMEOUT_MS;
      if (!running && Date.now() - okAt >= STALE_MS) setTick(t => t + 1);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // Functional updates, so an Undo never writes back a stale snapshot.
  const updateDismissed = (change) => setDismissed(prev => {
    const next = new Set(prev);
    change(next);
    try { localStorage.setItem(K_DIS, JSON.stringify([...next])); } catch {}
    return next;
  });

  const undismiss = (id) => updateDismissed(next => next.delete(id));

  const dismiss = (id) => {
    updateDismissed(next => next.add(id));
    showNotice("Dismissed", () => undismiss(id));
  };

  const updateBlocked = (change) => setBlocked(prev => {
    const next = new Set(prev);
    change(next);
    try { localStorage.setItem(K_BLOCKED, JSON.stringify([...next])); } catch {}
    return next;
  });

  const unblockDomain = (domain) => updateBlocked(next => next.delete(domain));

  const blockDomain = (link) => {
    const domain = getDomain(link);
    if (!domain) return;
    updateBlocked(next => next.add(domain));
    showNotice(`Blocked ${domain}`, () => unblockDomain(domain));
  };

  const clearAllDismissed = () => {
    const cleared = [...dismissed];
    updateDismissed(next => next.clear());
    showNotice("Restored all dismissed", () => updateDismissed(next => cleared.forEach(id => next.add(id))));
  };

  const likeArticle = (article) => {
    setPrefs(prev => {
      const entry = { id: article.id, title: article.title, sourceName: article.sourceName, date: new Date().toISOString() };
      const liked    = [entry, ...prev.liked.filter(a => a.id !== article.id)].slice(0, 50);
      const disliked = prev.disliked.filter(a => a.id !== article.id);
      const next = { liked, disliked };
      try { localStorage.setItem(K_PREFS, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const dislikeArticle = (article) => {
    setPrefs(prev => {
      const entry = { id: article.id, title: article.title, sourceName: article.sourceName, date: new Date().toISOString() };
      const disliked = [entry, ...prev.disliked.filter(a => a.id !== article.id)].slice(0, 50);
      const liked    = prev.liked.filter(a => a.id !== article.id);
      const next = { liked, disliked };
      try { localStorage.setItem(K_PREFS, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const unlikeArticle = (id) => {
    setPrefs(prev => {
      const next = { ...prev, liked: prev.liked.filter(a => a.id !== id) };
      try { localStorage.setItem(K_PREFS, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const undislikeArticle = (id) => {
    setPrefs(prev => {
      const next = { ...prev, disliked: prev.disliked.filter(a => a.id !== id) };
      try { localStorage.setItem(K_PREFS, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const saveSummary = (id, text) => {
    savedSummaries.current = [
      [id, { text, at: Date.now() }],
      ...savedSummaries.current.filter(([other]) => other !== id),
    ].slice(0, MAX_SAVED_SUMMARIES);
    try { localStorage.setItem(K_SUMS, JSON.stringify(Object.fromEntries(savedSummaries.current))); } catch {}
  };

  const summarize = async (article) => {
    setSummarizing(p => ({ ...p, [article.id]: true }));
    setSummaryErrors(p => { const n = { ...p }; delete n[article.id]; return n; });
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: article.title, content: article.content, link: article.link }),
      });
      const data = await res.json();
      if (data.summary) {
        setSummaries(p => ({ ...p, [article.id]: data.summary }));
        saveSummary(article.id, data.summary);
      } else {
        setSummaryErrors(p => ({ ...p, [article.id]: data.error || "Failed to summarize." }));
      }
    } catch {
      setSummaryErrors(p => ({ ...p, [article.id]: "Summary unavailable." }));
    } finally {
      setSummarizing(p => ({ ...p, [article.id]: false }));
    }
  };

  const runDigest = async () => {
    const unread = allSources;
    if (unread.length === 0) {
      showNotice(fetching ? "Feeds are still loading" : "No unread articles to pick from");
      return;
    }
    // A failed or empty reply keeps the digest you already have.
    const fail = () => {
      if (digest?.length) showNotice("Couldn't update digest");
      else setDigest([]);
    };
    setDigestLoading(true);
    try {
      const res = await fetch("/api/digest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articles: unread, preferences: prefs }),
      });
      const data = await res.json();
      const picks = (data.picks ?? []).map(p => ({
        ...p,
        article: unread[p.index - 1],
      })).filter(p => p.article);
      if (picks.length === 0) return fail();
      const createdAt = Date.now();
      setDigest(picks);
      setDigestCreatedAt(createdAt);
      try { localStorage.setItem(K_DIGEST, JSON.stringify({ createdAt, picks })); } catch {}
    } catch {
      fail();
    } finally {
      setDigestLoading(false);
    }
  };

  const openDigest = () => {
    setShowDigest(true);
    setActiveSrc(null);
    setShowDismissed(false);
    setShowBlocked(false);
    if (!digest && !digestLoading) runDigest();
  };

  const addSource = () => {
    if (!newName.trim() || !newUrl.trim()) return;
    const hue = (sources.length * 53 + 200) % 360;
    const src = { id: `custom-${Date.now()}`, name: newName.trim(), url: newUrl.trim(), color: hslToHex(hue, 55, 65) };
    const next = [...sources, src];
    setSources(next);
    try { localStorage.setItem(K_SRC, JSON.stringify(next)); } catch {}
    syncSourcesRemote(next);
    setNewName(""); setNewUrl(""); setShowAdd(false); setTick(t => t + 1);
    setSourcesVersion(v => v + 1);
  };

  const updateSources = (change) => {
    setSources(prev => {
      const next = change(prev);
      try { localStorage.setItem(K_SRC, JSON.stringify(next)); } catch {}
      syncSourcesRemote(next);
      return next;
    });
    setSourcesVersion(v => v + 1);
  };

  const removeSource = (id) => {
    const index = sources.findIndex(s => s.id === id);
    if (index < 0) return;
    const removed = sources[index];
    updateSources(prev => prev.filter(s => s.id !== id));
    if (activeSrc === id) setActiveSrc(null);
    showNotice(`Removed ${removed.name}`, () => updateSources(prev =>
      prev.some(s => s.id === id) ? prev : [...prev.slice(0, index), removed, ...prev.slice(index)]
    ));
  };

  const reorderSources = (fromId, toId) => {
    if (!fromId || fromId === toId) return;
    setSources(prev => {
      const next = [...prev];
      const fi = next.findIndex(s => s.id === fromId);
      const ti = next.findIndex(s => s.id === toId);
      if (fi < 0 || ti < 0) return prev;
      next.splice(ti, 0, next.splice(fi, 1)[0]);
      try { localStorage.setItem(K_SRC, JSON.stringify(next)); } catch {}
      syncSourcesRemote(next);
      return next;
    });
  };

  useEffect(() => { setShuffledIds(null); }, [sourcesVersion]);

  // Only a refresh you ask for resets the shuffle; the automatic one keeps it.
  const refreshFeeds = () => { setShuffledIds(null); setTick(t => t + 1); };

  const shuffle = () => {
    setShuffledIds(declusterBySource(shuffleArray(allSources)).map(a => a.id));
  };

  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <MobileApp
        sources={sources}
        articles={articles}
        dismissed={dismissed}
        blocked={blocked}
        srcStatus={srcStatus}
        fetching={fetching}
        activeSrc={activeSrc}
        setActiveSrc={setActiveSrc}
        showDismissed={showDismissed}
        setShowDismissed={setShowDismissed}
        summaries={summaries}
        summarizing={summarizing}
        summaryErrors={summaryErrors}
        shuffledIds={shuffledIds}
        onShuffle={shuffle}
        expandedId={expandedId}
        setExpandedId={setExpandedId}
        showAdd={showAdd}
        setShowAdd={setShowAdd}
        newName={newName}
        setNewName={setNewName}
        newUrl={newUrl}
        setNewUrl={setNewUrl}
        digest={digest}
        digestLoading={digestLoading}
        prefs={prefs}
        onAddSource={addSource}
        onRemoveSource={removeSource}
        onReorderSource={reorderSources}
        onRefresh={refreshFeeds}
        onDismiss={dismiss}
        onUndismiss={undismiss}
        onBlock={blockDomain}
        onUnblock={unblockDomain}
        onClearDismissed={clearAllDismissed}
        onLike={likeArticle}
        onDislike={dislikeArticle}
        onUnlike={unlikeArticle}
        onUndislike={undislikeArticle}
        onSummarize={summarize}
        onRunDigest={runDigest}
        countFor={countFor}
        digestCreatedAt={digestCreatedAt}
        notice={notice}
        onCloseNotice={() => setNotice(null)}
      />
    );
  }

  const likedIds    = new Set(prefs.liked.map(a => a.id));
  const dislikedIds = new Set(prefs.disliked.map(a => a.id));

  return (
    <div style={{ display:"flex", height:"100vh", fontFamily:"'Noto Sans Nabataean',sans-serif", background:C.bg, color:C.text, overflow:"hidden" }}>

      {/* ── SIDEBAR ── */}
      <aside style={{ width:230, minWidth:230, background:C.surface, borderRight:`1px solid ${C.border}`, display:"flex", flexDirection:"column", overflow:"hidden" }}>
        <div style={{ padding:"18px 16px 16px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:12 }}>
          <img src="/favicon.svg" alt="" width="36" height="36" style={{ opacity:0.9, flexShrink:0 }} />
          <div>
            <div style={{ fontSize:21, color:C.bright, fontWeight:600, letterSpacing:"-0.03em", lineHeight:1 }}>NewsDesk</div>
            <div style={{ fontSize:9, color:C.accent, letterSpacing:"0.18em", textTransform:"uppercase", marginTop:5 }}>▸ RSS Feed</div>
          </div>
        </div>

        <nav style={{ padding:"10px 8px", flex:1, overflowY:"auto" }}>
          {/* Digest */}
          <NavItem
            active={showDigest}
            onClick={openDigest}
            color="#a78bfa" label="✦ Top 5 Digest" count={null} isSpecial
          />
          <div style={{ height:1, background:C.border, margin:"6px 8px" }} />
          <NavItem
            active={!activeSrc && !showDismissed && !showDigest && !showBlocked}
            onClick={() => { setActiveSrc(null); setShowDismissed(false); setShowDigest(false); setShowBlocked(false); }}
            color={C.accent} label="All sources" count={countFor(null)} isAll
          />
          <div style={{ height:1, background:C.border, margin:"6px 8px" }} />
          {sources.map(src => (
            <div
              key={src.id}
              onDragOver={e => { e.preventDefault(); setDragOverId(src.id); }}
              onDrop={e => { e.preventDefault(); reorderSources(dragSrcId, src.id); setDragSrcId(null); setDragOverId(null); }}
              onDragEnd={() => { setDragSrcId(null); setDragOverId(null); }}
              style={{
                opacity: dragSrcId === src.id ? 0.35 : 1,
                transition: "opacity 0.1s",
                borderTop: dragOverId === src.id && dragSrcId !== src.id
                  ? `2px solid ${C.accent}` : "2px solid transparent",
              }}
            >
              <NavItem
                active={activeSrc === src.id}
                onClick={() => { setActiveSrc(src.id); setShowDismissed(false); setShowDigest(false); setShowBlocked(false); }}
                color={src.color} label={src.name} count={countFor(src.id)}
                error={srcStatus[src.id] === "error"}
                onRemove={() => removeSource(src.id)}
                onDragStart={e => { setDragSrcId(src.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", src.id); }}
              />
            </div>
          ))}
          <div style={{ height:1, background:C.border, margin:"6px 8px" }} />
          <NavItem
            active={showDismissed}
            onClick={() => { setShowDismissed(true); setActiveSrc(null); setShowDigest(false); setShowBlocked(false); }}
            color={C.muted} label="Dismissed" count={dismissed.size}
          />
          {blocked.size > 0 && (
            <NavItem
              active={showBlocked}
              onClick={() => { setShowBlocked(true); setShowDismissed(false); setActiveSrc(null); setShowDigest(false); }}
              color={C.red} label="Blocked" count={blocked.size}
            />
          )}
        </nav>

        <div style={{ padding:"10px 8px", borderTop:`1px solid ${C.border}`, display:"flex", flexDirection:"column", gap:6 }}>
          {showAdd ? (
            <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
              <input className="nd-inp" style={inputSt} placeholder="Source name" value={newName} onChange={e => setNewName(e.target.value)} />
              <input className="nd-inp" style={inputSt} placeholder="RSS feed URL" value={newUrl} onChange={e => setNewUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && addSource()} />
              <div style={{ display:"flex", gap:5 }}>
                <button onClick={addSource} style={{ ...btnBase, flex:1, color:C.accent, borderColor:"rgba(232,135,75,0.4)", background:"rgba(232,135,75,0.1)" }}>Add feed</button>
                <button onClick={() => { setShowAdd(false); setNewName(""); setNewUrl(""); }} style={{ ...btnBase, color:C.muted }}>✕</button>
              </div>
            </div>
          ) : (
            <GhostBtn onClick={() => setShowAdd(true)} label="+ Add RSS source" />
          )}
          <GhostBtn onClick={refreshFeeds} label="↻ Refresh all feeds" />
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
        <div style={{ padding:"12px 20px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
          {showDigest ? (
            <>
              <span style={{ fontSize:11, color:"#a78bfa", background:"rgba(167,139,250,0.12)", border:"1px solid rgba(167,139,250,0.3)", padding:"3px 12px", borderRadius:20 }}>
                ✦ Top 5 Digest
              </span>
              {!digestLoading && digest && (
                <button onClick={runDigest} style={{ ...btnBase, fontSize:10, color:C.muted, padding:"2px 8px" }}>↻ Regenerate</button>
              )}
            </>
          ) : showBlocked ? (
            <span style={{ fontSize:11, color:C.red, background:"rgba(224,82,82,0.1)", border:`1px solid rgba(224,82,82,0.3)`, padding:"3px 12px", borderRadius:20 }}>
              ⊘ Blocked domains
            </span>
          ) : (
            <>
              <span style={{ fontSize:11, color:C.bright, background:"rgba(232,135,75,0.15)", border:"1px solid rgba(232,135,75,0.3)", padding:"3px 12px", borderRadius:20 }}>
                {fetching && articles.length === 0 ? "loading…" : `${countFor(activeSrc)} unread`}
              </span>
              {activeSrc && <span style={{ fontSize:11, color: sources.find(s => s.id === activeSrc)?.color }}>/ {sources.find(s => s.id === activeSrc)?.name}</span>}
              {showDismissed && <span style={{ fontSize:11, color:C.muted }}>/ Dismissed</span>}
              {fetching && articles.length > 0 && <span style={{ fontSize:10, color:C.muted, animation:"pulse 1.2s ease-in-out infinite" }}>refreshing…</span>}
              {!activeSrc && !showDismissed && (
                <button onClick={shuffle} disabled={visible.length < 2} style={{ ...btnBase, fontSize:10, color:C.accent, padding:"2px 10px" }}>
                  🔀 Shuffle
                </button>
              )}
            </>
          )}
          {showDismissed && dismissed.size > 0 && (
            <button onClick={clearAllDismissed} style={{ ...btnBase, fontSize:10, color:C.red, borderColor:"rgba(224,82,82,0.3)", padding:"2px 8px" }}>
              Clear all
            </button>
          )}
          <span style={{ marginLeft:"auto", fontSize:10, color:C.muted }}>articles persist until dismissed</span>
        </div>

        <div style={{ flex:1, overflowY:"auto", padding:"16px 20px" }}>
          {showBlocked ? (
            <BlockedPanel blocked={blocked} onUnblock={unblockDomain} />
          ) : showDigest ? (
            <DigestPanel
              digest={digest}
              createdAt={digestCreatedAt}
              loading={digestLoading}
              dismissed={dismissed}
              summaries={summaries}
              summarizing={summarizing}
              summaryErrors={summaryErrors}
              expandedId={expandedId}
              likedIds={likedIds}
              dislikedIds={dislikedIds}
              onToggle={id => setExpandedId(expandedId === id ? null : id)}
              onSummarize={summarize}
              onDismiss={dismiss}
              onBlock={blockDomain}
              onLike={likeArticle}
              onDislike={dislikeArticle}
              onUnlike={unlikeArticle}
              onUndislike={undislikeArticle}
            />
          ) : fetching && articles.length === 0 ? (
            <div style={{ display:"flex", justifyContent:"center", alignItems:"center", height:160, color:C.muted, fontSize:12, gap:8 }}>
              <span style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${C.border}`, borderTopColor:C.accent, display:"inline-block", animation:"spin 0.7s linear infinite" }} />
              fetching feeds…
            </div>
          ) : visible.length === 0 ? (
            <div style={{ textAlign:"center", padding:60, color:C.muted, fontSize:12 }}>
              {showDismissed ? "Nothing dismissed yet." : "All caught up ✓"}
            </div>
          ) : visible.map(article => (
            <ArticleCard
              key={article.id}
              article={article}
              isDismissed={dismissed.has(article.id)}
              isExpanded={expandedId === article.id}
              summary={summaries[article.id]}
              isSummarizing={summarizing[article.id]}
              summaryError={summaryErrors[article.id]}
              isLiked={likedIds.has(article.id)}
              isDisliked={dislikedIds.has(article.id)}
              onToggle={() => setExpandedId(expandedId === article.id ? null : article.id)}
              onSummarize={() => summarize(article)}
              onDismiss={() => dismiss(article.id)}
              onUndismiss={() => undismiss(article.id)}
              onBlock={() => blockDomain(article.link)}
              onLike={() => likeArticle(article)}
              onDislike={() => dislikeArticle(article)}
              onUnlike={() => unlikeArticle(article.id)}
              onUndislike={() => undislikeArticle(article.id)}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

function DigestPanel({ digest, createdAt, loading, dismissed, summaries, summarizing, summaryErrors, expandedId, likedIds, dislikedIds, onToggle, onSummarize, onDismiss, onBlock, onLike, onDislike, onUnlike, onUndislike }) {
  if (loading) {
    return (
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:220, gap:12 }}>
        <span style={{ width:16, height:16, borderRadius:"50%", border:"2px solid #1e2230", borderTopColor:"#a78bfa", display:"inline-block", animation:"spin 0.7s linear infinite" }} />
        <span style={{ fontSize:12, color:"#4a5268" }}>asking Claude to pick the best stories…</span>
      </div>
    );
  }
  if (!digest) return null;
  if (digest.length === 0) {
    return <div style={{ textAlign:"center", padding:60, color:"#4a5268", fontSize:12 }}>Could not generate digest. Try refreshing feeds first.</div>;
  }
  const visible = digest.filter(pick => !dismissed.has(pick.article.id));
  if (visible.length === 0) {
    return <div style={{ textAlign:"center", padding:60, color:"#4a5268", fontSize:12 }}>All digest articles dismissed.</div>;
  }
  return (
    <div>
      <div style={{ marginBottom:18, padding:"10px 14px", background:"rgba(167,139,250,0.06)", border:"1px solid rgba(167,139,250,0.18)", borderRadius:8 }}>
        <div style={{ fontSize:9, color:"#a78bfa", letterSpacing:"0.18em", textTransform:"uppercase", marginBottom:4 }}>▸ AI-curated · top 5 from {new Date(createdAt ?? Date.now()).toLocaleDateString("en-US", { month:"short", day:"numeric" })}</div>
        <div style={{ fontSize:11, color:"#4a5268", lineHeight:1.6 }}>Claude ranked these as the stories most likely to catch your attention right now.</div>
      </div>
      {visible.map((pick, i) => (
        <DigestCard
          key={pick.article.id}
          rank={i + 1}
          pick={pick}
          isExpanded={expandedId === pick.article.id}
          summary={summaries[pick.article.id]}
          isSummarizing={summarizing[pick.article.id]}
          summaryError={summaryErrors[pick.article.id]}
          isLiked={likedIds?.has(pick.article.id)}
          isDisliked={dislikedIds?.has(pick.article.id)}
          onToggle={() => onToggle(pick.article.id)}
          onSummarize={() => onSummarize(pick.article)}
          onDismiss={() => onDismiss(pick.article.id)}
          onBlock={() => onBlock(pick.article.link)}
          onLike={() => onLike(pick.article)}
          onDislike={() => onDislike(pick.article)}
          onUnlike={() => onUnlike(pick.article.id)}
          onUndislike={() => onUndislike(pick.article.id)}
        />
      ))}
    </div>
  );
}

function DigestCard({ rank, pick, isExpanded, summary, isSummarizing, summaryError, isLiked, isDisliked, onToggle, onSummarize, onDismiss, onBlock, onLike, onDislike, onUnlike, onUndislike }) {
  const { article, reason } = pick;
  const [hov, setHov] = useState(false);
  const [btnHov, setBtnHov] = useState(null);

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ background:C.surface, borderRadius:8, marginBottom:10, overflow:"hidden", border:`1px solid ${hov ? "#2a2f42" : C.border}`, transition:"border-color 0.15s" }}
    >
      <div onClick={onToggle} style={{ padding:"14px 16px 8px", cursor:"pointer" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:9 }}>
          <span style={{ fontSize:13, fontWeight:600, color:"#a78bfa", minWidth:22 }}>#{rank}</span>
          <span style={{
            fontSize:9, padding:"2px 8px", borderRadius:3, letterSpacing:"0.08em",
            textTransform:"uppercase", fontWeight:500,
            color: article.sourceColor, background:`${article.sourceColor}18`, border:`1px solid ${article.sourceColor}30`,
          }}>
            {article.sourceName}
          </span>
          <span style={{ fontSize:10, color:"#4a5268" }}>{ago(article.pubDate)}</span>
          <span style={{ marginLeft:"auto", fontSize:10, color:"#4a5268" }}>{isExpanded ? "▲" : "▼"}</span>
        </div>
        <div style={{ fontFamily:"'Bitter',Georgia,serif", fontSize:15, lineHeight:1.4, fontWeight:600, color:C.bright, marginBottom:7 }}>
          {article.title}
        </div>
        <div style={{ fontSize:11, color:"#a78bfa", lineHeight:1.55, fontStyle:"italic" }}>
          {reason}
        </div>
      </div>

      {isExpanded && article.excerpt && (
        <div style={{ padding:"0 16px 10px", fontSize:12, color:"#5d6680", lineHeight:1.75 }}>
          {article.excerpt}
        </div>
      )}

      {summary && (
        <div style={{ margin:"0 16px 12px", padding:"10px 12px", background:"rgba(232,135,75,0.06)", border:"1px solid rgba(232,135,75,0.2)", borderRadius:6 }}>
          <div style={{ fontSize:9, color:"#e8874b", textTransform:"uppercase", letterSpacing:"0.14em", marginBottom:5 }}>▸ AI Summary</div>
          <div style={{ fontSize:12, color:C.text, lineHeight:1.7 }}>{summary}</div>
        </div>
      )}

      {summaryError && (
        <div role="alert" style={{ padding:"0 16px 8px", fontSize:11, color:C.red, lineHeight:1.5 }}>{summaryError}</div>
      )}

      <div style={{ padding:"6px 16px 12px", display:"flex", gap:6, alignItems:"center" }}>
        <a href={article.link} target="_blank" rel="noreferrer"
          onMouseEnter={() => setBtnHov("read")} onMouseLeave={() => setBtnHov(null)}
          style={{ ...actionBtn, color:C.text, borderColor: btnHov === "read" ? C.text : C.border, textDecoration:"none" }}>
          ↗ Read
        </a>
        {!summary && (
          <button disabled={isSummarizing} onClick={onSummarize}
            onMouseEnter={() => setBtnHov("sum")} onMouseLeave={() => setBtnHov(null)}
            style={{ ...actionBtn, color:"#e8874b", borderColor: btnHov === "sum" && !isSummarizing ? "#e8874b" : "rgba(232,135,75,0.3)", background: btnHov === "sum" && !isSummarizing ? "rgba(232,135,75,0.1)" : "none", opacity: isSummarizing ? 0.55 : 1 }}>
            {isSummarizing ? "⟳ Thinking…" : summaryError ? "⚠ Retry" : "✦ AI Summary"}
          </button>
        )}
        <LikeDislikeButtons
          isLiked={isLiked} isDisliked={isDisliked}
          onLike={onLike} onDislike={onDislike}
          onUnlike={onUnlike} onUndislike={onUndislike}
        />
        <button onClick={onBlock}
          onMouseEnter={() => setBtnHov("blk")} onMouseLeave={() => setBtnHov(null)}
          style={{ ...actionBtn, marginLeft:"auto", display:"flex", alignItems:"center", gap:4,
            color: btnHov === "blk" ? C.red : "rgba(224,82,82,0.45)",
            borderColor: btnHov === "blk" ? C.red : "transparent" }}>
          <BlockIcon color={btnHov === "blk" ? C.red : "rgba(224,82,82,0.45)"} />
          {btnHov === "blk" && <span>Block</span>}
        </button>
        <button onClick={onDismiss}
          onMouseEnter={() => setBtnHov("dis")} onMouseLeave={() => setBtnHov(null)}
          style={{ ...actionBtn, color: btnHov === "dis" ? C.red : C.muted, borderColor: btnHov === "dis" ? C.red : "transparent" }}>
          ✕ Dismiss
        </button>
      </div>
    </div>
  );
}

function BlockIcon({ size = 12, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none"
         stroke={color} strokeWidth="1.6" strokeLinecap="round"
         style={{ display:"block", flexShrink:0 }}>
      <circle cx="7" cy="7" r="5.8" />
      <line x1="2.9" y1="2.9" x2="11.1" y2="11.1" />
    </svg>
  );
}

function SignalFull({ color }) {
  return (
    <svg width="16" height="13" viewBox="0 0 16 13" fill={color} style={{ display:"block" }}>
      <rect x="0"    y="9" width="3"   height="4"  rx="0.5"/>
      <rect x="4.5"  y="6" width="3"   height="7"  rx="0.5"/>
      <rect x="9"    y="3" width="3"   height="10" rx="0.5"/>
      <rect x="13.5" y="0" width="2.5" height="13" rx="0.5"/>
    </svg>
  );
}

function SignalLow({ color }) {
  return (
    <svg width="16" height="13" viewBox="0 0 16 13" style={{ display:"block" }}>
      <rect x="0"    y="9" width="3"   height="4"  rx="0.5" fill={color}/>
      <rect x="4.5"  y="6" width="3"   height="7"  rx="0.5" fill={color} opacity="0.2"/>
      <rect x="9"    y="3" width="3"   height="10" rx="0.5" fill={color} opacity="0.2"/>
      <rect x="13.5" y="0" width="2.5" height="13" rx="0.5" fill={color} opacity="0.2"/>
    </svg>
  );
}

function LikeDislikeButtons({ isLiked, isDisliked, onLike, onDislike, onUnlike, onUndislike }) {
  const [hov, setHov] = useState(null);

  const likeColor    = isLiked    ? "#4ade80" : hov === "like"    ? "#4ade80" : C.muted;
  const dislikeColor = isDisliked ? "#e05252" : hov === "dislike" ? "#e05252" : C.muted;

  return (
    <div style={{ display:"flex", gap:3 }}>
      <button
        onClick={isLiked ? onUnlike : onLike}
        onMouseEnter={() => setHov("like")} onMouseLeave={() => setHov(null)}
        title={isLiked ? "Remove like" : "Like — trains your digest"}
        style={{
          ...actionBtn,
          display:"flex", alignItems:"center", justifyContent:"center",
          borderColor: isLiked ? "rgba(74,222,128,0.4)" : hov === "like" ? "rgba(74,222,128,0.3)" : "transparent",
          background:  isLiked ? "rgba(74,222,128,0.08)" : "none",
          padding:"5px 8px",
        }}>
        <SignalFull color={likeColor} />
      </button>
      <button
        onClick={isDisliked ? onUndislike : onDislike}
        onMouseEnter={() => setHov("dislike")} onMouseLeave={() => setHov(null)}
        title={isDisliked ? "Remove dislike" : "Dislike — trains your digest"}
        style={{
          ...actionBtn,
          display:"flex", alignItems:"center", justifyContent:"center",
          borderColor: isDisliked ? "rgba(224,82,82,0.4)" : hov === "dislike" ? "rgba(224,82,82,0.3)" : "transparent",
          background:  isDisliked ? "rgba(224,82,82,0.08)" : "none",
          padding:"5px 8px",
        }}>
        <SignalLow color={dislikeColor} />
      </button>
    </div>
  );
}

function GripIcon() {
  return (
    <svg width="9" height="13" viewBox="0 0 9 13" fill="currentColor" style={{ display:"block" }}>
      <circle cx="2.5" cy="2"   r="1.2"/><circle cx="6.5" cy="2"   r="1.2"/>
      <circle cx="2.5" cy="6.5" r="1.2"/><circle cx="6.5" cy="6.5" r="1.2"/>
      <circle cx="2.5" cy="11"  r="1.2"/><circle cx="6.5" cy="11"  r="1.2"/>
    </svg>
  );
}

function NavItem({ active, onClick, color, label, count, isAll, isSpecial, error, onRemove, onDragStart }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display:"flex", alignItems:"center", gap:8, padding:"7px 8px",
        borderRadius:6, cursor:"pointer", marginBottom:2,
        background: active
          ? isSpecial ? "rgba(167,139,250,0.1)" : "rgba(232,135,75,0.1)"
          : hov ? "rgba(255,255,255,0.035)" : "transparent",
        transition:"background 0.15s",
      }}
    >
      {onDragStart && (
        <span
          draggable
          onDragStart={onDragStart}
          onClick={e => e.stopPropagation()}
          title="Drag to reorder"
          style={{
            color: hov ? "#4a5268" : "transparent",
            transition: "color 0.15s",
            cursor: "grab",
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            marginLeft: -2,
          }}
        >
          <GripIcon />
        </span>
      )}
      <span style={{ width:7, height:7, borderRadius:"50%", background:color, flexShrink:0 }} />
      <span style={{ fontSize:12, color: active ? (isSpecial ? "#a78bfa" : "#e8874b") : "#c8cdd8", flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
        {label}
      </span>
      {error
        ? <span style={{ fontSize:9, color:"#e05252", flexShrink:0 }}>err</span>
        : count != null && (
          <span style={{
            fontSize:10, padding:"1px 7px", borderRadius:10, flexShrink:0,
            color: count > 0 ? "#e8874b" : "#4a5268",
            background: count > 0 ? "rgba(232,135,75,0.15)" : "rgba(255,255,255,0.05)",
          }}>
            {count}
          </span>
        )
      }
      {onRemove && hov && (
        <button
          onClick={e => { e.stopPropagation(); onRemove(); }}
          style={{ background:"none", border:"none", color:"#e05252", cursor:"pointer", fontSize:14, padding:"0 2px", lineHeight:1 }}
        >×</button>
      )}
    </div>
  );
}

function ArticleCard({ article, isDismissed, isExpanded, summary, isSummarizing, summaryError, isLiked, isDisliked, onToggle, onSummarize, onDismiss, onUndismiss, onBlock, onLike, onDislike, onUnlike, onUndislike }) {
  const [hov, setHov] = useState(false);
  const [btnHov, setBtnHov] = useState(null);

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: C.surface, borderRadius:8, marginBottom:10, overflow:"hidden",
        border: `1px solid ${hov ? "#242938" : C.border}`,
        transition:"border-color 0.15s", opacity: isDismissed ? 0.55 : 1,
      }}
    >
      <div onClick={onToggle} style={{ padding:"14px 16px 8px", cursor:"pointer" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:9 }}>
          <span style={{
            fontSize:9, padding:"2px 8px", borderRadius:3, letterSpacing:"0.08em",
            textTransform:"uppercase", fontWeight:500, flexShrink:0,
            color: article.sourceColor,
            background: `${article.sourceColor}18`,
            border: `1px solid ${article.sourceColor}30`,
          }}>
            {article.sourceName}
          </span>
          <span style={{ fontSize:10, color:"#4a5268" }}>{ago(article.pubDate)}</span>
          <span style={{ marginLeft:"auto", fontSize:10, color:"#4a5268" }}>{isExpanded ? "▲" : "▼"}</span>
        </div>
        <div style={{
          fontFamily:"'Bitter',Georgia,serif", fontSize:15, lineHeight:1.4, fontWeight:600,
          color: isDismissed ? "#4a5268" : "#eef0f5",
          textDecoration: isDismissed ? "line-through" : "none",
        }}>
          {article.title}
        </div>
      </div>

      {article.excerpt && (
        <div style={{
          padding:"0 16px 10px", fontSize:12, color:"#5d6680", lineHeight:1.75,
          display: isExpanded ? "block" : "-webkit-box",
          WebkitLineClamp: isExpanded ? "unset" : 2,
          WebkitBoxOrient:"vertical",
          overflow: isExpanded ? "visible" : "hidden",
        }}>
          {article.excerpt}
        </div>
      )}

      {summary && (
        <div style={{ margin:"0 16px 12px", padding:"10px 12px", background:"rgba(232,135,75,0.06)", border:"1px solid rgba(232,135,75,0.2)", borderRadius:6 }}>
          <div style={{ fontSize:9, color:"#e8874b", textTransform:"uppercase", letterSpacing:"0.14em", marginBottom:5 }}>▸ AI Summary</div>
          <div style={{ fontSize:12, color:"#c8cdd8", lineHeight:1.7 }}>{summary}</div>
        </div>
      )}

      {summaryError && (
        <div role="alert" style={{ padding:"0 16px 8px", fontSize:11, color:C.red, lineHeight:1.5 }}>{summaryError}</div>
      )}

      <div style={{ padding:"6px 16px 12px", display:"flex", gap:6, alignItems:"center" }}>
        <a href={article.link} target="_blank" rel="noreferrer"
          onMouseEnter={() => setBtnHov("read")} onMouseLeave={() => setBtnHov(null)}
          style={{ ...actionBtn, color:"#c8cdd8", borderColor: btnHov === "read" ? "#c8cdd8" : "#1e2230", textDecoration:"none" }}>
          ↗ Read
        </a>
        {!summary && (
          <button disabled={isSummarizing} onClick={onSummarize}
            onMouseEnter={() => setBtnHov("sum")} onMouseLeave={() => setBtnHov(null)}
            style={{ ...actionBtn, color:"#e8874b", borderColor: btnHov === "sum" && !isSummarizing ? "#e8874b" : "rgba(232,135,75,0.3)", background: btnHov === "sum" && !isSummarizing ? "rgba(232,135,75,0.1)" : "none", opacity: isSummarizing ? 0.55 : 1 }}>
            {isSummarizing ? "⟳ Thinking…" : summaryError ? "⚠ Retry" : "✦ AI Summary"}
          </button>
        )}
        <LikeDislikeButtons
          isLiked={isLiked} isDisliked={isDisliked}
          onLike={onLike} onDislike={onDislike}
          onUnlike={onUnlike} onUndislike={onUndislike}
        />
        {isDismissed ? (
          <button onClick={onUndismiss}
            onMouseEnter={() => setBtnHov("restore")} onMouseLeave={() => setBtnHov(null)}
            style={{ ...actionBtn, marginLeft:"auto", color: btnHov === "restore" ? "#e8874b" : "#4a5268", borderColor: btnHov === "restore" ? "#e8874b" : "transparent" }}>
            ↩ Restore
          </button>
        ) : (
          <>
            <button onClick={onBlock}
              onMouseEnter={() => setBtnHov("blk")} onMouseLeave={() => setBtnHov(null)}
              style={{ ...actionBtn, marginLeft:"auto", display:"flex", alignItems:"center", gap:4,
                color: btnHov === "blk" ? C.red : "rgba(224,82,82,0.45)",
                borderColor: btnHov === "blk" ? C.red : "transparent" }}>
              <BlockIcon color={btnHov === "blk" ? C.red : "rgba(224,82,82,0.45)"} />
              {btnHov === "blk" && <span>Block</span>}
            </button>
            <button onClick={onDismiss}
              onMouseEnter={() => setBtnHov("dis")} onMouseLeave={() => setBtnHov(null)}
              style={{ ...actionBtn, color: btnHov === "dis" ? C.red : C.muted, borderColor: btnHov === "dis" ? C.red : "transparent" }}>
              ✕ Dismiss
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function BlockedPanel({ blocked, onUnblock }) {
  const domains = [...blocked].sort();
  if (domains.length === 0) {
    return <div style={{ textAlign:"center", padding:60, color:"#4a5268", fontSize:12 }}>No blocked domains.</div>;
  }
  return (
    <div>
      <div style={{ marginBottom:14, padding:"10px 14px", background:"rgba(224,82,82,0.06)", border:"1px solid rgba(224,82,82,0.18)", borderRadius:8 }}>
        <div style={{ fontSize:9, color:"#e05252", letterSpacing:"0.18em", textTransform:"uppercase", marginBottom:4 }}>▸ Blocked domains</div>
        <div style={{ fontSize:11, color:"#4a5268", lineHeight:1.6 }}>Articles from these domains are hidden. Click Unblock to restore them.</div>
      </div>
      {domains.map(domain => (
        <div key={domain} style={{ display:"flex", alignItems:"center", gap:10, padding:"11px 14px", background:"#12151c", borderRadius:7, marginBottom:6, border:"1px solid #1e2230" }}>
          <span style={{ flex:1, fontSize:12, color:"#c8cdd8", fontFamily:"'Noto Sans Nabataean',sans-serif" }}>{domain}</span>
          <button onClick={() => onUnblock(domain)}
            style={{ background:"none", border:"1px solid rgba(224,82,82,0.35)", color:"#e05252", fontFamily:"'Noto Sans Nabataean',sans-serif", fontSize:10, padding:"4px 10px", borderRadius:4, cursor:"pointer" }}>
            Unblock
          </button>
        </div>
      ))}
    </div>
  );
}

function GhostBtn({ onClick, label }) {
  const [hov, setHov] = useState(false);
  return (
    <button onClick={onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ ...btnBase, width:"100%", textAlign:"left", color: hov ? "#e8874b" : "#4a5268", borderColor: hov ? "#e8874b" : "#1e2230", transition:"all 0.15s" }}>
      {label}
    </button>
  );
}

const btnBase   = { background:"none", border:"1px solid #1e2230", color:"#4a5268", fontFamily:"'Noto Sans Nabataean',sans-serif", fontSize:11, padding:"6px 10px", borderRadius:5, cursor:"pointer" };
const inputSt   = { width:"100%", background:"#0b0d12", border:"1px solid #1e2230", color:"#c8cdd8", fontFamily:"'Noto Sans Nabataean',sans-serif", fontSize:11, padding:"7px 9px", borderRadius:4 };
const actionBtn = { fontFamily:"'Noto Sans Nabataean',sans-serif", fontSize:10, padding:"5px 10px", borderRadius:4, cursor:"pointer", border:"1px solid", background:"none", transition:"all 0.15s" };
