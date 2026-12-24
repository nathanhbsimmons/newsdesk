import { useState, useEffect, useRef } from "react";
import { hslToHex } from "../utils.js";
import { load, save } from "./storage.js";

const KEY = "nd-sources";

const DEFAULT_SOURCES = [
  { id: "tldr",       name: "TLDR",           url: "https://tldr.tech/rss",                         color: "#4FC3F7" },
  { id: "platformer", name: "Platformer",     url: "https://www.platformer.news/feed",              color: "#CE93D8" },
  { id: "404media",   name: "404 Media",      url: "https://www.404media.co/rss/",                  color: "#EF5350" },
  { id: "pragmatic",  name: "Pragmatic Eng.", url: "https://newsletter.pragmaticengineer.com/feed", color: "#FFA726" },
  { id: "techmeme",   name: "Techmeme",       url: "https://www.techmeme.com/feed.xml",             color: "#66BB6A" },
  { id: "devto",      name: "Dev.to",         url: "https://dev.to/feed",                           color: "#42A5F5" },
];

const HSL_RE = /^hsl\((\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)%,\s*(\d+(?:\.\d+)?)%\)$/i;

// Older custom sources stored their color as an hsl() string, which breaks
// the `${color}1a`-style alpha suffix used for badge/pill fills everywhere.
function migrateSourceColor(src) {
  const m = HSL_RE.exec(src.color || "");
  if (!m) return src;
  return { ...src, color: hslToHex(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])) };
}

const upload = (sources) => fetch("/api/prefs", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ sources }),
}).catch(() => {});

function applyOrder(sources, order) {
  const map = new Map(sources.map(s => [s.id, s]));
  const ordered = order.filter(id => map.has(id)).map(id => map.get(id));
  return [...ordered, ...sources.filter(s => !order.includes(s.id))];
}

// The source list, kept in localStorage and synced across devices.
export function useSources() {
  const [sources, setSources] = useState(() => load(KEY, DEFAULT_SOURCES, list => list.map(migrateSourceColor)));
  const latest = useRef(sources);
  // Uploading before a successful read could replace a list we never saw.
  const serverRead = useRef(false);

  const apply = (next) => {
    latest.current = next;
    setSources(next);
    save(KEY, next);
  };

  const change = (next) => {
    apply(next);
    if (serverRead.current) upload(next);
  };

  useEffect(() => {
    fetch("/api/prefs")
      .then(r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))
      .then(({ data }) => {
        serverRead.current = true;
        if (!data) {
          // Nothing saved yet: seed the server with whatever is loaded here.
          upload(latest.current);
        } else if (data.sources) {
          const next = data.sources.map(migrateSourceColor);
          const migrated = next.some((s, i) => s !== data.sources[i]);
          (migrated ? change : apply)(next);
        } else if (data.sourceOrder) {
          // Legacy: only the order was saved.
          apply(applyOrder(latest.current, data.sourceOrder));
        }
      })
      .catch(() => {});
  }, []);

  const addSource = (name, url) => {
    const hue = (latest.current.length * 53 + 200) % 360;
    change([...latest.current, { id: `custom-${Date.now()}`, name, url, color: hslToHex(hue, 55, 65) }]);
  };

  const removeSource = (id) => change(latest.current.filter(s => s.id !== id));

  const restoreSource = (source, index) => {
    if (latest.current.some(s => s.id === source.id)) return;
    change([...latest.current.slice(0, index), source, ...latest.current.slice(index)]);
  };

  const reorderSources = (fromId, toId) => {
    const next = [...latest.current];
    const from = next.findIndex(s => s.id === fromId);
    const to   = next.findIndex(s => s.id === toId);
    if (from < 0 || to < 0 || from === to) return;
    next.splice(to, 0, next.splice(from, 1)[0]);
    change(next);
  };

  return { sources, addSource, removeSource, restoreSource, reorderSources };
}
