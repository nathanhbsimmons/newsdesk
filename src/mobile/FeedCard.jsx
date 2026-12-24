import { MC, TYPE } from "../mobileTheme.js";
import { CardActions, AiSummary, CardHeader, Headline } from "./CardParts.jsx";
import SwipeableCard from "./SwipeableCard.jsx";

export default function MobileFeedCard({ article, isDismissed, isExpanded, summary, isSummarizing, summaryError,
                          isLiked, isDisliked, onToggle, onSummarize,
                          onDismiss, onUndismiss, onSwipeLeft, onMore, onLike, onDislike, onUnlike, onUndislike }) {
  return (
    <SwipeableCard articleId={article.id} onDismiss={onDismiss} onSwipeLeft={onSwipeLeft} disabled={isDismissed}>
      <div style={{ background: MC.surf, borderBottom: `1px solid ${MC.border}` }}>
        <CardHeader article={article} isExpanded={isExpanded} onToggle={onToggle} />
        <Headline article={article} isDismissed={isDismissed} clamp={!isExpanded} />

        {/* Excerpt (also expands/collapses the card) */}
        {article.excerpt && (
          // Padding sits outside the clamp: inside it, a sliced third line shows through.
          <div onClick={onToggle} style={{ padding: "0 16px 6px", cursor: "pointer", userSelect: "none" }}>
            <div style={{
              fontSize: TYPE.body, color: MC.excerpt, lineHeight: 1.5,
              fontFamily: "'Noto Sans Nabataean', sans-serif",
              display: isExpanded ? "block" : "-webkit-box",
              WebkitLineClamp: isExpanded ? "unset" : 2,
              WebkitBoxOrient: "vertical", overflow: isExpanded ? "visible" : "hidden",
            }}>
              {article.excerpt}
            </div>
          </div>
        )}

        {summary && <AiSummary text={summary} />}

        <CardActions
          isDismissed={isDismissed}
          summary={summary} isSummarizing={isSummarizing} summaryError={summaryError}
          isLiked={isLiked} isDisliked={isDisliked}
          onSummarize={onSummarize} onUndismiss={onUndismiss} onMore={onMore}
          onLike={onLike} onDislike={onDislike} onUnlike={onUnlike} onUndislike={onUndislike}
        />
      </div>
    </SwipeableCard>
  );
}
