// Desktop layout for NewsDesk — renders above 768 px viewport width.
// All state + handlers are passed in as props from the parent NewsDesk component.
// The pieces of the layout are in src/desktop/.

import ArticleCard from "./desktop/ArticleCard.jsx";
import BlockedPanel from "./desktop/BlockedPanel.jsx";
import DigestPanel from "./desktop/DigestPanel.jsx";
import Sidebar from "./desktop/Sidebar.jsx";
import TopBar from "./desktop/TopBar.jsx";
import { C } from "./desktop/styles.js";

export default function DesktopApp({
  sources, articles, visible, dismissed, blocked, srcStatus, fetching,
  activeSrc, setActiveSrc, showDismissed, setShowDismissed,
  showDigest, setShowDigest, showBlocked, setShowBlocked,
  summaries, summarizing, summaryErrors, onShuffle,
  expandedId, setExpandedId,
  showAdd, setShowAdd, newName, setNewName, newUrl, setNewUrl,
  digest, digestCreatedAt, digestLoading, prefs,
  onAddSource, onRemoveSource, onReorderSource, onRefresh,
  onDismiss, onUndismiss, onBlock, onUnblock, onClearDismissed,
  onLike, onDislike, onUnlike, onUndislike,
  onSummarize, onRunDigest, countFor,
}) {
  const openDigest = () => {
    setShowDigest(true);
    setActiveSrc(null);
    setShowDismissed(false);
    setShowBlocked(false);
    if (!digest && !digestLoading) onRunDigest();
  };

  const likedIds    = new Set(prefs.liked.map(a => a.id));
  const dislikedIds = new Set(prefs.disliked.map(a => a.id));

  return (
    <div style={{ display:"flex", height:"100vh", fontFamily:"'Noto Sans Nabataean',sans-serif", background:C.bg, color:C.text, overflow:"hidden" }}>

      <Sidebar
        sources={sources}
        srcStatus={srcStatus}
        dismissed={dismissed}
        blocked={blocked}
        countFor={countFor}
        activeSrc={activeSrc}
        setActiveSrc={setActiveSrc}
        showDismissed={showDismissed}
        setShowDismissed={setShowDismissed}
        showDigest={showDigest}
        setShowDigest={setShowDigest}
        showBlocked={showBlocked}
        setShowBlocked={setShowBlocked}
        showAdd={showAdd}
        setShowAdd={setShowAdd}
        newName={newName}
        setNewName={setNewName}
        newUrl={newUrl}
        setNewUrl={setNewUrl}
        onAddSource={onAddSource}
        onRemoveSource={onRemoveSource}
        onReorderSource={onReorderSource}
        onRefresh={onRefresh}
        onOpenDigest={openDigest}
      />

      <main style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
        <TopBar
          sources={sources}
          articles={articles}
          dismissed={dismissed}
          fetching={fetching}
          countFor={countFor}
          activeSrc={activeSrc}
          showDismissed={showDismissed}
          showDigest={showDigest}
          showBlocked={showBlocked}
          digest={digest}
          digestLoading={digestLoading}
          onRunDigest={onRunDigest}
          onShuffle={onShuffle}
          onClearDismissed={onClearDismissed}
          canShuffle={visible.length >= 2}
        />

        <div style={{ flex:1, overflowY:"auto", padding:"16px 20px" }}>
          {showBlocked ? (
            <BlockedPanel blocked={blocked} onUnblock={onUnblock} />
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
              onSummarize={onSummarize}
              onDismiss={onDismiss}
              onBlock={onBlock}
              onLike={onLike}
              onDislike={onDislike}
              onUnlike={onUnlike}
              onUndislike={onUndislike}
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
              onSummarize={() => onSummarize(article)}
              onDismiss={() => onDismiss(article.id)}
              onUndismiss={() => onUndismiss(article.id)}
              onBlock={() => onBlock(article.link)}
              onLike={() => onLike(article)}
              onDislike={() => onDislike(article)}
              onUnlike={() => onUnlike(article.id)}
              onUndislike={() => onUndislike(article.id)}
            />
          ))}
        </div>
      </main>
    </div>
  );
}
