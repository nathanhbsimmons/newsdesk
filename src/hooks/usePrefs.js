import { useMemo } from "react";
import { getDomain } from "../utils.js";
import { useStoredState } from "./storage.js";

const MAX_SIGNALS = 50;

function useStoredSet(key) {
  const [list, setList] = useStoredState(key, [], v => [...v]);
  const set = useMemo(() => new Set(list), [list]);
  return {
    set,
    add:    (v) => setList(prev => prev.includes(v) ? prev : [...prev, v]),
    remove: (v) => setList(prev => prev.filter(x => x !== v)),
    clear:  () => setList([]),
  };
}

// What the reader has dismissed, blocked, liked and disliked on this device.
export function usePrefs() {
  const dismissed = useStoredSet("nd-dismissed");
  const blocked   = useStoredSet("nd-blocked");
  const [prefs, setPrefs] = useStoredState("nd-prefs", { liked: [], disliked: [] },
    v => ({ liked: [...v.liked], disliked: [...v.disliked] }));

  const without = (list, id) => list.filter(a => a.id !== id);
  const signal = (to, from) => ({ id, title, sourceName }) => {
    const entry = { id, title, sourceName, date: new Date().toISOString() };
    setPrefs(prev => ({
      [to]:   [entry, ...without(prev[to], id)].slice(0, MAX_SIGNALS),
      [from]: without(prev[from], id),
    }));
  };
  const unsignal = (key) => (id) => setPrefs(prev => ({ ...prev, [key]: without(prev[key], id) }));

  return {
    dismissed: dismissed.set,
    dismiss: dismissed.add,
    undismiss: dismissed.remove,
    clearAllDismissed: dismissed.clear,

    blocked: blocked.set,
    blockDomain: (link) => { const domain = getDomain(link); if (domain) blocked.add(domain); },
    unblockDomain: blocked.remove,

    prefs,
    likeArticle: signal("liked", "disliked"),
    dislikeArticle: signal("disliked", "liked"),
    unlikeArticle: unsignal("liked"),
    undislikeArticle: unsignal("disliked"),
  };
}
