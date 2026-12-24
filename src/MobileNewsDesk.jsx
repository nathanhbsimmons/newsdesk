// src/MobileNewsDesk.jsx
// Mobile layout for NewsDesk — renders at ≤ 768 px viewport width.
// All state + handlers are passed in as props from the parent NewsDesk component.
// The pieces of the layout are in src/mobile/.

import { useState, useLayoutEffect, useRef } from "react";
import { buildObsidianClipUrl } from "./utils.js";
import { useVisibleArticles } from "./useVisibleArticles.js";
import { MC, TYPE } from "./mobileTheme.js";
import { NoticeBar, ActionSheet } from "./MobileOverlays.jsx";
import MobileTopBar from "./mobile/TopBar.jsx";
import MobileSourcePills from "./mobile/SourcePills.jsx";
import MobileFeedCard from "./mobile/FeedCard.jsx";
import MobileDigestView from "./mobile/DigestView.jsx";
import MobileSourcesView from "./mobile/SourcesView.jsx";
import MobileBottomNav from "./mobile/BottomNav.jsx";
import { mBtn } from "./mobile/styles.js";

export default function MobileApp({
  sources, articles, dismissed, blocked, srcStatus, fetching,
  activeSrc, setActiveSrc, showDismissed, setShowDismissed,
  summaries, summarizing, summaryErrors, shuffledIds, onShuffle,
  expandedId, setExpandedId,
  showAdd, setShowAdd, newName, setNewName, newUrl, setNewUrl,
  digest, digestCreatedAt, digestLoading, prefs,
  onAddSource, onRemoveSource, onReorderSource, onRefresh,
  onDismiss, onUndismiss, onBlock, onUnblock, onClearDismissed,
  onLike, onDislike, onUnlike, onUndislike,
  onSummarize, onRunDigest, countFor,
  notice, onCloseNotice,
}) {
  const [tab, setTab] = useState("feed");

  // The feed unmounts on other tabs, so its scroll offset is kept here, along
  // with the first card on screen: new stories arriving above must not move it.
  const feedRef = useRef(null);
  const feedTop = useRef(0);
  const anchor = useRef(null);
  const recordPosition = () => {
    const feed = feedRef.current;
    if (!feed) return;
    feedTop.current = feed.scrollTop;
    const edge = feed.getBoundingClientRect().top;
    const card = [...feed.querySelectorAll("[data-article-id]")]
      .find(c => c.getBoundingClientRect().bottom > edge);
    anchor.current = card
      ? { id: card.dataset.articleId, offset: card.getBoundingClientRect().top - edge }
      : null;
  };
  useLayoutEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    feed.scrollTop = feedTop.current;
    if (feedTop.current === 0 || !anchor.current) return;
    const card = [...feed.querySelectorAll("[data-article-id]")]
      .find(c => c.dataset.articleId === anchor.current.id);
    if (!card) return;
    const offset = card.getBoundingClientRect().top - feed.getBoundingClientRect().top;
    feed.scrollTop += offset - anchor.current.offset;
  }, [tab, articles]);
  useLayoutEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 0;
    feedTop.current = 0;
  }, [activeSrc, showDismissed]);
  useLayoutEffect(recordPosition); // after every render, once the position is settled

  const likedIds    = new Set(prefs.liked.map(a => a.id));
  const dislikedIds = new Set(prefs.disliked.map(a => a.id));

  const handleTab = (t) => {
    setTab(t);
    if (t === "digest" && !digest && !digestLoading) onRunDigest();
  };

  const clip = (article) => { window.location.href = buildObsidianClipUrl(article); };

  const [sheetArticle, setSheetArticle] = useState(null);
  const sheetOpener = useRef(null);
  const openSheet = (article, opener) => { sheetOpener.current = opener; setSheetArticle(article); };
  const closeSheet = () => {
    setSheetArticle(null);
    sheetOpener.current?.focus({ preventScroll: true });
  };

  const { visible } = useVisibleArticles({
    articles, dismissed, blocked, activeSrc, showDismissed, shuffledIds,
  });

  return (
    <div style={{
      display: "flex", flexDirection: "column",
      height: "100dvh",
      background: MC.bg, color: MC.text, overflow: "hidden",
    }}>
      <MobileTopBar
        tab={tab}
        unreadCount={countFor(activeSrc)}
        fetching={fetching}
        onRefresh={onRefresh}
        digestLoading={digestLoading}
        onRegenerate={onRunDigest}
        activeSrc={activeSrc}
        showDismissed={showDismissed}
        onShuffle={onShuffle}
      />

      {/* ── Feed tab ── */}
      {tab === "feed" && (
        <>
          <MobileSourcePills
            sources={sources}
            activeSrc={activeSrc}
            showDismissed={showDismissed}
            countFor={countFor}
            onSelect={(id) => {
              if (id === "__dismissed") { setShowDismissed(true); setActiveSrc(null); }
              else { setActiveSrc(id); setShowDismissed(false); }
            }}
          />
          <div
            ref={feedRef}
            data-testid="feed-scroll"
            onScroll={recordPosition}
            style={{ flex: 1, overflowY: "auto", overflowAnchor: "none", WebkitOverflowScrolling: "touch" }}>
            {showDismissed && dismissed.size > 0 && (
              <div style={{ display: "flex", justifyContent: "flex-end", padding: "8px 14px 2px" }}>
                <button onClick={onClearDismissed}
                  style={{ ...mBtn, width: "auto", padding: "7px 14px", fontSize: TYPE.meta, color: MC.red, borderColor: "rgba(240,106,106,0.3)" }}>
                  Clear all
                </button>
              </div>
            )}
            {fetching && articles.length === 0 ? (
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: 160, gap: 8, color: MC.muted, fontSize: TYPE.meta, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>
                <span style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid #1e2230", borderTopColor: MC.accent, display: "inline-block", animation: "spin 0.7s linear infinite" }} />
                fetching feeds…
              </div>
            ) : visible.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 32px", color: MC.muted, fontSize: TYPE.meta, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>
                {showDismissed ? "Nothing dismissed yet." : "All caught up ✓"}
              </div>
            ) : (
              visible.map(article => (
                <MobileFeedCard
                  key={article.id}
                  article={article}
                  isDismissed={dismissed.has(article.id)}
                  isExpanded={expandedId === article.id}
                  summary={summaries[article.id]}
                  isSummarizing={summarizing[article.id]}
                  summaryError={summaryErrors?.[article.id]}
                  isLiked={likedIds.has(article.id)}
                  isDisliked={dislikedIds.has(article.id)}
                  onToggle={() => setExpandedId(expandedId === article.id ? null : article.id)}
                  onSummarize={() => onSummarize(article)}
                  onDismiss={() => onDismiss(article.id)}
                  onUndismiss={() => onUndismiss(article.id)}
                  onSwipeLeft={() => clip(article)}
                  onMore={opener => openSheet(article, opener)}
                  onLike={() => onLike(article)}
                  onDislike={() => onDislike(article)}
                  onUnlike={() => onUnlike(article.id)}
                  onUndislike={() => onUndislike(article.id)}
                />
              ))
            )}
          </div>
        </>
      )}

      {/* ── Digest tab ── */}
      {tab === "digest" && (
        <MobileDigestView
          digest={digest} createdAt={digestCreatedAt} loading={digestLoading} dismissed={dismissed} blocked={blocked}
          summaries={summaries} summarizing={summarizing} summaryErrors={summaryErrors}
          expandedId={expandedId} likedIds={likedIds} dislikedIds={dislikedIds}
          onToggle={id => setExpandedId(expandedId === id ? null : id)}
          onSummarize={onSummarize} onDismiss={onDismiss}
          onSwipeLeft={clip} onMore={openSheet}
          onLike={onLike} onDislike={onDislike}
          onUnlike={onUnlike} onUndislike={onUndislike}
        />
      )}

      {/* ── Sources tab ── */}
      {tab === "sources" && (
        <MobileSourcesView
          sources={sources} srcStatus={srcStatus} onRemove={onRemoveSource} onReorder={onReorderSource}
          blocked={blocked} onUnblock={onUnblock}
          showAdd={showAdd} setShowAdd={setShowAdd}
          newName={newName} setNewName={setNewName}
          newUrl={newUrl}   setNewUrl={setNewUrl}
          onAdd={onAddSource} onRefresh={onRefresh}
        />
      )}

      <NoticeBar notice={notice} onClose={onCloseNotice} />
      <MobileBottomNav tab={tab} onTab={handleTab} />
      <ActionSheet
        article={sheetArticle}
        onDismiss={() => onDismiss(sheetArticle.id)}
        onClip={() => clip(sheetArticle)}
        onBlock={() => onBlock(sheetArticle.link)}
        onClose={closeSheet}
      />
    </div>
  );
}
