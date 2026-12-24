import { MC, TYPE } from "../mobileTheme.js";
import { getDomain } from "../utils.js";
import { CardActions, AiSummary, CardHeader, Headline } from "./CardParts.jsx";
import SwipeableCard from "./SwipeableCard.jsx";

function MobileDigestCard({ rank, pick, isExpanded, summary, isSummarizing, summaryError,
                            isLiked, isDisliked, onToggle, onSummarize,
                            onDismiss, onSwipeLeft, onMore, onLike, onDislike, onUnlike, onUndislike }) {
  const { article, reason } = pick;
  return (
    <SwipeableCard articleId={article.id} onDismiss={onDismiss} onSwipeLeft={onSwipeLeft}>
      <div style={{ background: MC.surf, borderBottom: `1px solid ${MC.border}` }}>
        <CardHeader article={article} rank={rank} isExpanded={isExpanded} onToggle={onToggle} />
        <Headline article={article} />
        <div onClick={onToggle} style={{ padding: "0 16px 8px", cursor: "pointer", userSelect: "none", fontSize: TYPE.body, color: MC.purple, lineHeight: 1.5, fontStyle: "italic", fontFamily: "'Bitter', Georgia, serif" }}>
          {reason}
        </div>
        {isExpanded && article.excerpt && (
          <div onClick={onToggle} style={{ padding: "0 16px 10px", cursor: "pointer", userSelect: "none", fontSize: TYPE.body, color: MC.excerpt, lineHeight: 1.5, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>
            {article.excerpt}
          </div>
        )}
        {summary && <AiSummary text={summary} />}
        <CardActions
          isDismissed={false}
          summary={summary} isSummarizing={isSummarizing} summaryError={summaryError}
          isLiked={isLiked} isDisliked={isDisliked}
          onSummarize={onSummarize} onMore={onMore}
          onLike={onLike} onDislike={onDislike} onUnlike={onUnlike} onUndislike={onUndislike}
        />
      </div>
    </SwipeableCard>
  );
}

export default function MobileDigestView({ digest, createdAt, loading, dismissed, blocked, summaries, summarizing, summaryErrors, expandedId,
                            likedIds, dislikedIds, onToggle, onSummarize, onDismiss, onSwipeLeft, onMore,
                            onLike, onDislike, onUnlike, onUndislike }) {
  if (loading && !digest?.length) {
    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
        <span style={{ width: 18, height: 18, borderRadius: "50%", border: "2px solid #1e2230", borderTopColor: MC.purple, display: "inline-block", animation: "spin 0.7s linear infinite" }} />
        <span style={{ fontSize: TYPE.meta, color: MC.muted, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>asking Claude to pick the best stories…</span>
      </div>
    );
  }
  if (!digest) {
    return (
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: TYPE.meta, color: MC.muted, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>No digest yet.</span>
      </div>
    );
  }
  if (digest.length === 0) {
    return (
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 32px", textAlign: "center" }}>
        <span style={{ fontSize: TYPE.meta, color: MC.muted, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>Could not generate digest. Refresh feeds first.</span>
      </div>
    );
  }
  const visible = digest.filter(p => !dismissed.has(p.article.id) && !blocked.has(getDomain(p.article.link)));
  return (
    <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
      {/* Header banner */}
      <div style={{ margin: "12px 14px 4px", padding: "12px 14px", background: "rgba(167,139,250,0.06)", border: "1px solid rgba(167,139,250,0.2)", borderRadius: 10 }}>
        <div style={{ fontSize: TYPE.label, color: MC.purple, letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 4, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>
          ▸ AI-curated · {new Date(createdAt ?? Date.now()).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
        </div>
        <div style={{ fontSize: TYPE.meta, color: MC.muted, lineHeight: 1.6, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>
          Claude ranked these as the stories most likely to catch your attention.
        </div>
      </div>
      {visible.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 32px", color: MC.muted, fontSize: TYPE.body, lineHeight: 1.5, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>
          You've finished this digest. Tap ↻ at the top for a new one.
        </div>
      )}
      {visible.map((pick, i) => (
        <MobileDigestCard
          key={pick.article.id}
          rank={i + 1}
          pick={pick}
          isExpanded={expandedId === pick.article.id}
          summary={summaries[pick.article.id]}
          isSummarizing={summarizing[pick.article.id]}
          summaryError={summaryErrors?.[pick.article.id]}
          isLiked={likedIds?.has(pick.article.id)}
          isDisliked={dislikedIds?.has(pick.article.id)}
          onToggle={() => onToggle(pick.article.id)}
          onSummarize={() => onSummarize(pick.article)}
          onDismiss={() => onDismiss(pick.article.id)}
          onSwipeLeft={() => onSwipeLeft(pick.article)}
          onMore={opener => onMore(pick.article, opener)}
          onLike={() => onLike(pick.article)}
          onDislike={() => onDislike(pick.article)}
          onUnlike={() => onUnlike(pick.article.id)}
          onUndislike={() => onUndislike(pick.article.id)}
        />
      ))}
    </div>
  );
}
