import { useState, useEffect, useRef } from "react";
import { getDomain, shuffleArray, declusterBySource } from "./utils.js";
import { useSources } from "./hooks/useSources.js";
import { useArticles } from "./hooks/useArticles.js";
import { usePrefs } from "./hooks/usePrefs.js";
import { useAI } from "./hooks/useAI.js";
import { useVisibleArticles } from "./useVisibleArticles.js";
import DesktopApp from "./DesktopNewsDesk.jsx";
import MobileApp from "./MobileNewsDesk.jsx";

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

export default function NewsDesk() {
  const [notice, setNotice] = useState(null);
  const noticeId = useRef(0);
  const showNotice = (message, onUndo) => setNotice({ id: ++noticeId.current, message, onUndo });

  const sourceList = useSources();
  const { sources } = sourceList;
  const { articles, srcStatus, fetching, refresh } = useArticles(sources);
  const {
    dismissed, blocked, undismiss, unblockDomain,
    prefs, likeArticle, dislikeArticle, unlikeArticle, undislikeArticle, ...lists
  } = usePrefs();
  const {
    summaries, summarizing, summaryErrors, summarize,
    digest, digestCreatedAt, digestLoading, ...ai
  } = useAI(showNotice);

  const [activeSrc, setActiveSrc]     = useState(null);
  const [showDismissed, setShowDismissed] = useState(false);
  const [showBlocked, setShowBlocked]   = useState(false);
  const [showDigest, setShowDigest]   = useState(false);
  const [shuffledIds, setShuffledIds] = useState(null);
  const [expandedId, setExpandedId]   = useState(null);
  const [showAdd, setShowAdd]         = useState(false);
  const [newName, setNewName]         = useState("");
  const [newUrl, setNewUrl]           = useState("");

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

  const dismiss = (id) => {
    lists.dismiss(id);
    showNotice("Dismissed", () => undismiss(id));
  };

  const blockDomain = (link) => {
    const domain = getDomain(link);
    if (!domain) return;
    lists.blockDomain(domain);
    showNotice(`Blocked ${domain}`, () => unblockDomain(domain));
  };

  const clearAllDismissed = () => {
    const cleared = [...dismissed];
    lists.clearAllDismissed();
    showNotice("Restored all dismissed", () => lists.dismiss(...cleared));
  };

  const runDigest = () => {
    if (allSources.length > 0) ai.runDigest(allSources, prefs);
    else showNotice(fetching ? "Feeds are still loading" : "No unread articles to pick from");
  };

  const addSource = () => {
    if (!newName.trim() || !newUrl.trim()) return;
    sourceList.addSource(newName.trim(), newUrl.trim());
    setNewName(""); setNewUrl(""); setShowAdd(false);
    setShuffledIds(null);
  };

  const removeSource = (id) => {
    const index = sources.findIndex(s => s.id === id);
    if (index < 0) return;
    const removed = sources[index];
    sourceList.removeSource(id);
    if (activeSrc === id) setActiveSrc(null);
    setShuffledIds(null);
    showNotice(`Removed ${removed.name}`, () => {
      sourceList.restoreSource(removed, index);
      setShuffledIds(null);
    });
  };

  // Only a refresh you ask for resets the shuffle; the automatic one keeps it.
  const refreshFeeds = () => { setShuffledIds(null); refresh(); };

  const shuffle = () => {
    setShuffledIds(declusterBySource(shuffleArray(allSources)).map(a => a.id));
  };

  const layoutProps = {
    sources, articles, dismissed, blocked, srcStatus, fetching, activeSrc, setActiveSrc,
    showDismissed, setShowDismissed, summaries, summarizing, summaryErrors, expandedId,
    setExpandedId, showAdd, setShowAdd, newName, setNewName, newUrl, setNewUrl, digest,
    digestLoading, prefs, countFor, digestCreatedAt,
    onShuffle: shuffle,
    onAddSource: addSource,
    onRemoveSource: removeSource,
    onReorderSource: sourceList.reorderSources,
    onRefresh: refreshFeeds,
    onDismiss: dismiss,
    onUndismiss: undismiss,
    onBlock: blockDomain,
    onUnblock: unblockDomain,
    onClearDismissed: clearAllDismissed,
    onLike: likeArticle,
    onDislike: dislikeArticle,
    onUnlike: unlikeArticle,
    onUndislike: undislikeArticle,
    onSummarize: summarize,
    onRunDigest: runDigest,
  };

  if (useIsMobile()) {
    return (
      <MobileApp
        {...layoutProps}
        shuffledIds={shuffledIds}
        notice={notice}
        onCloseNotice={() => setNotice(null)}
      />
    );
  }

  return (
    <DesktopApp
      {...layoutProps}
      visible={visible}
      showDigest={showDigest}
      setShowDigest={setShowDigest}
      showBlocked={showBlocked}
      setShowBlocked={setShowBlocked}
    />
  );
}
