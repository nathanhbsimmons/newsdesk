// src/MobileNewsDesk.jsx
// Mobile layout for NewsDesk — renders at ≤ 768 px viewport width.
// All state + handlers are passed in as props from the parent NewsDesk component.

import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { ago, getDomain, buildObsidianClipUrl } from "./utils.js";
import { useVisibleArticles } from "./useVisibleArticles.js";
import { MC, TYPE } from "./mobileTheme.js";
import { NoticeBar, ActionSheet } from "./MobileOverlays.jsx";

function LoadingDots() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep(s => (s + 1) % 3), 400);
    return () => clearInterval(id);
  }, []);
  return (
    <span style={{ display: "inline-flex", gap: 1 }}>
      {[0, 1, 2].map(i => (
        <span key={i} style={{ opacity: i <= step ? 1 : 0.2 }}>·</span>
      ))}
    </span>
  );
}

// ── Shared style objects ────────────────────────────────────────────────────
const mInput = {
  width: "100%", background: "#0b0d12", border: "1px solid #1e2230",
  color: "#c8cdd8", fontFamily: "'Noto Sans Nabataean', sans-serif",
  fontSize: TYPE.input, padding: "11px 13px", borderRadius: 9, outline: "none",
  boxSizing: "border-box",
};
const mBtn = {
  width: "100%", background: "none", border: "1px solid #1e2230",
  color: MC.muted, fontFamily: "'Noto Sans Nabataean', sans-serif",
  fontSize: TYPE.body, minHeight: 44, padding: "10px 16px", borderRadius: 9, cursor: "pointer",
  textAlign: "center", boxSizing: "border-box",
};
const iconBtn = {
  display: "flex", alignItems: "center", justifyContent: "center",
  background: "transparent", border: "1px solid transparent",
  borderRadius: 9, cursor: "pointer", flexShrink: 0,
};

// ── Thumb icons (outline, filled when active) ───────────────────────────────
function ThumbIcon({ down = false, color, filled }) {
  return (
    <svg data-icon={down ? "thumb-down" : "thumb-up"} width="18" height="18" viewBox="0 0 24 24"
      fill={filled ? color : "none"} fillOpacity={0.25} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      style={{ display: "block", transform: down ? "rotate(180deg)" : "none" }}>
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </svg>
  );
}

// ── Like / dislike buttons ──────────────────────────────────────────────────
function MobileSignal({ isLiked, isDisliked, onLike, onDislike, onUnlike, onUndislike }) {
  const likeCol    = isLiked    ? MC.green : MC.muted;
  const dislikeCol = isDisliked ? MC.red   : MC.muted;
  return (
    <div style={{ display: "flex", gap: 2 }}>
      <button
        onClick={isLiked ? onUnlike : onLike}
        aria-label={isLiked ? "Remove like" : "Like"}
        aria-pressed={!!isLiked}
        style={{
          ...iconBtn, width: 44, height: 44,
          borderColor: isLiked ? "rgba(74,222,128,0.3)"  : "transparent",
          background:  isLiked ? "rgba(74,222,128,0.08)" : "transparent",
        }}>
        <ThumbIcon color={likeCol} filled={isLiked} />
      </button>
      <button
        onClick={isDisliked ? onUndislike : onDislike}
        aria-label={isDisliked ? "Remove dislike" : "Dislike"}
        aria-pressed={!!isDisliked}
        style={{
          ...iconBtn, width: 44, height: 44,
          borderColor: isDisliked ? "rgba(240,106,106,0.3)"  : "transparent",
          background:  isDisliked ? "rgba(240,106,106,0.08)" : "transparent",
        }}>
        <ThumbIcon down color={dislikeCol} filled={isDisliked} />
      </button>
    </div>
  );
}

// ── Top app bar ─────────────────────────────────────────────────────────────
function MobileTopBar({ tab, unreadCount, fetching, onRefresh, digestLoading, onRegenerate,
                        activeSrc, showDismissed, onShuffle }) {
  const onDigest = tab === "digest";
  const busy = onDigest ? digestLoading : fetching;
  return (
    <div style={{
      height: "calc(56px + env(safe-area-inset-top, 0px) + 10px)",
      flexShrink: 0, boxSizing: "border-box",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "calc(env(safe-area-inset-top, 0px) + 10px) 16px 0",
      background: MC.surf, borderBottom: `1px solid ${MC.border}`,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <img src="/favicon.svg" alt="" width="26" height="26" style={{ opacity: 0.88, flexShrink: 0 }} />
        <span style={{
          fontSize: 19, fontWeight: 600, color: MC.bright,
          letterSpacing: "-0.03em", lineHeight: 1,
          fontFamily: "'Noto Sans Nabataean', sans-serif",
        }}>
          NewsDesk
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {tab === "feed" && (
          <span style={{
            fontSize: TYPE.meta, color: MC.accent, padding: "3px 10px",
            background: "rgba(232,135,75,0.1)", border: "1px solid rgba(232,135,75,0.25)",
            borderRadius: 20, fontFamily: "'Noto Sans Nabataean', sans-serif",
          }}>
            {fetching ? "…" : `${unreadCount} unread`}
          </span>
        )}
        {tab === "digest" && (
          <span style={{
            fontSize: TYPE.meta, color: MC.purple, padding: "3px 10px",
            background: "rgba(167,139,250,0.1)", border: "1px solid rgba(167,139,250,0.25)",
            borderRadius: 20, fontFamily: "'Noto Sans Nabataean', sans-serif",
          }}>
            ✦ digest
          </span>
        )}
        {tab === "feed" && !activeSrc && !showDismissed && (
          <button
            onClick={onShuffle}
            aria-label="Shuffle"
            style={{ ...iconBtn, width: 44, height: 44 }}>
            <ShuffleIcon color={MC.muted} />
          </button>
        )}
        <button
          onClick={onDigest ? onRegenerate : onRefresh}
          disabled={onDigest && digestLoading}
          aria-label={onDigest ? "Regenerate digest" : "Refresh feeds"}
          style={{
            ...iconBtn, width: 44, height: 44, fontSize: 20, fontFamily: "inherit",
            color: !busy ? MC.muted : onDigest ? MC.purple : MC.accent,
          }}>
          <span style={{ display: "inline-block", animation: busy ? "spin 0.8s linear infinite" : "none" }}>↻</span>
        </button>
      </div>
    </div>
  );
}

// ── Source filter pills (horizontal scroll) ─────────────────────────────────
// A 30px capsule centred in a 44px tap target.
function Pill({ active, color, onClick, children }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      style={{
        height: 44, minWidth: 44, padding: "0 3px", flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: "transparent", border: "none", cursor: "pointer",
      }}>
      <span style={{
        height: 30, padding: "0 12px", borderRadius: 15, whiteSpace: "nowrap",
        display: "flex", alignItems: "center", gap: 5,
        fontFamily: "'Noto Sans Nabataean', sans-serif", fontSize: TYPE.meta,
        border: "1px solid",
        background:  active ? `${color}1a` : "transparent",
        borderColor: active ? `${color}55` : MC.border,
        color:       active ? color : MC.muted,
      }}>
        {children}
      </span>
    </button>
  );
}

function MobileSourcePills({ sources, activeSrc, showDismissed, countFor, onSelect }) {
  const allSrcs = [{ id: null, name: "All", color: MC.accent }, ...sources];
  return (
    <div style={{
      height: 48, flexShrink: 0,
      display: "flex", alignItems: "center",
      overflowX: "auto", padding: "0 11px",
      background: MC.surf, borderBottom: `1px solid ${MC.border}`,
      scrollbarWidth: "none", msOverflowStyle: "none",
      WebkitOverflowScrolling: "touch",
    }}>
      {allSrcs.map(src => {
        const count = countFor(src.id);
        return (
          <Pill
            key={src.id ?? "__all"}
            active={src.id === null ? (!activeSrc && !showDismissed) : activeSrc === src.id}
            color={src.color}
            onClick={() => onSelect(src.id)}>
            <span>{src.name}</span>
            {count > 0 && <span>{count}</span>}
          </Pill>
        );
      })}
      <Pill active={showDismissed} color={MC.text} onClick={() => onSelect("__dismissed")}>
        Dismissed
      </Pill>
    </div>
  );
}

// ── Shared card action strip ────────────────────────────────────────────────
function CardActions({ isDismissed, summary, isSummarizing, summaryError, isLiked, isDisliked,
                       onSummarize, onUndismiss, onMore, onLike, onDislike, onUnlike, onUndislike }) {
  return (
    <>
    {summaryError && (
      <div role="alert" style={{ padding: "0 16px 6px", fontSize: TYPE.meta, color: MC.red, lineHeight: 1.5, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>
        {summaryError}
      </div>
    )}
    <div style={{ display: "flex", alignItems: "center", padding: "0 4px 6px 13px" }}>
      {!summary && (
        // A 32px capsule centred in a 44px tap target.
        <button
          onClick={onSummarize}
          disabled={isSummarizing}
          style={{
            height: 44, minWidth: 44, padding: "0 3px", flexShrink: 0,
            display: "flex", alignItems: "center",
            background: "transparent", border: "none",
            cursor: isSummarizing ? "default" : "pointer",
          }}>
          <span style={{
            display: "flex", alignItems: "center", height: 32, padding: "0 13px", borderRadius: 16,
            border: "1px solid rgba(167,139,250,0.4)", color: MC.purple, whiteSpace: "nowrap",
            fontFamily: "'Noto Sans Nabataean', sans-serif", fontSize: TYPE.meta,
          }}>
            {isSummarizing ? <LoadingDots /> : summaryError ? "⚠ Retry" : "✦ AI"}
          </span>
        </button>
      )}
      {isDismissed && (
        <button onClick={onUndismiss} aria-label="Restore article"
          style={{ ...iconBtn, width: 44, height: 44, color: MC.muted, fontSize: TYPE.title, fontFamily: "inherit" }}>
          ↩
        </button>
      )}
      <div style={{ flex: 1 }} />
      <MobileSignal
        isLiked={isLiked} isDisliked={isDisliked}
        onLike={onLike} onDislike={onDislike}
        onUnlike={onUnlike} onUndislike={onUndislike}
      />
      {!isDismissed && (
        <button
          onClick={e => onMore(e.currentTarget)}
          aria-label="More actions"
          aria-haspopup="dialog"
          style={{ ...iconBtn, width: 44, height: 44 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" stroke={MC.muted} strokeWidth="3.5" strokeLinecap="round" style={{ display: "block" }}>
            <path d="M5 12h.01M12 12h.01M19 12h.01" />
          </svg>
        </button>
      )}
    </div>
    </>
  );
}

// ── AI summary panel (collapsible) ──────────────────────────────────────────
function AiSummary({ text }) {
  const [open, setOpen] = useState(true);
  const font = "'Noto Sans Nabataean', sans-serif";
  return (
    <div style={{ margin: "0 16px 10px", padding: "0 12px", background: "rgba(167,139,250,0.06)", border: "1px solid rgba(167,139,250,0.2)", borderRadius: 7 }}>
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          width: "100%", height: 44, padding: 0, background: "transparent", border: "none", cursor: "pointer",
        }}>
        <span style={{ fontSize: TYPE.label, color: MC.purple, textTransform: "uppercase", letterSpacing: "0.14em", fontFamily: font }}>▸ AI Summary</span>
        <span style={{ fontSize: TYPE.label, color: MC.muted, fontFamily: font }}>{open ? "Hide ▲" : "Show ▼"}</span>
      </button>
      {open && (
        <div style={{ paddingBottom: 12, fontSize: TYPE.body, color: MC.text, lineHeight: 1.5, fontFamily: font }}>{text}</div>
      )}
    </div>
  );
}

// ── Swipe-right-to-dismiss wrapper ──────────────────────────────────────────
const SWIPE_DISMISS_THRESHOLD = 90;
const SWIPE_CLIP_THRESHOLD = 90;
const CLICK_AFTER_DRAG_MS = 500;

function SwipeableCard({ articleId, onDismiss, onSwipeLeft, disabled, children }) {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef({ x: 0, y: 0 });
  const axis = useRef(null);
  const draggedAt = useRef(0);

  const onTouchStart = (e) => {
    draggedAt.current = 0;
    if (disabled) return;
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY };
    axis.current = null;
    setDragging(true);
  };
  const onTouchMove = (e) => {
    if (disabled || !dragging) return;
    const t = e.touches[0];
    const dx = t.clientX - start.current.x;
    const dy = t.clientY - start.current.y;
    if (!axis.current) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      axis.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    if (axis.current === "x") {
      setDragX(Math.max(-140, Math.min(140, dx)));
    }
  };
  const reset = () => {
    if (axis.current === "x") draggedAt.current = Date.now();
    setDragging(false);
    setDragX(0);
    axis.current = null;
  };
  const onTouchEnd = () => {
    if (disabled) return;
    if (dragX > SWIPE_DISMISS_THRESHOLD) onDismiss();
    else if (dragX < -SWIPE_CLIP_THRESHOLD && onSwipeLeft) onSwipeLeft();
    reset();
  };
  // A swipe that starts on the headline must not also open the article.
  const onClickCapture = (e) => {
    if (Date.now() - draggedAt.current > CLICK_AFTER_DRAG_MS) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div data-article-id={articleId} style={{ position: "relative", overflow: "hidden" }}>
      <div style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center",
        padding: "0 18px", background: "rgba(240,106,106,0.14)", color: MC.red,
        fontSize: TYPE.meta, fontFamily: "'Noto Sans Nabataean', sans-serif",
        opacity: dragX > 12 ? Math.min(1, dragX / SWIPE_DISMISS_THRESHOLD) : 0,
      }}>
        ✕ Dismiss
      </div>
      <div style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "flex-end",
        padding: "0 18px", background: "rgba(155,109,255,0.14)", color: MC.obsidian,
        fontSize: TYPE.meta, fontFamily: "'Noto Sans Nabataean', sans-serif",
        opacity: dragX < -12 ? Math.min(1, -dragX / SWIPE_CLIP_THRESHOLD) : 0,
      }}>
        📤 Clip to Obsidian
      </div>
      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={reset}
        onClickCapture={onClickCapture}
        style={{
          position: "relative",
          touchAction: "pan-y", // the browser scrolls vertically; sideways drags are ours
          transform: `translateX(${dragX}px)`,
          transition: dragging ? "none" : "transform 0.2s ease",
        }}>
        {children}
      </div>
    </div>
  );
}

// ── Shared card header and headline ─────────────────────────────────────────
function CardHeader({ article, rank, isExpanded, onToggle }) {
  const font = "'Noto Sans Nabataean', sans-serif";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, height: 44, padding: "0 4px 0 16px" }}>
      {rank && <span style={{ fontSize: 14, fontWeight: 700, color: MC.purple, minWidth: 24, fontFamily: font }}>#{rank}</span>}
      <span style={{
        fontSize: TYPE.label, padding: "2px 7px", borderRadius: 3,
        letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 500,
        color: article.sourceColor,
        background: `${article.sourceColor}18`,
        border: `1px solid ${article.sourceColor}30`,
        fontFamily: font,
      }}>
        {article.sourceName}
      </span>
      <span style={{ fontSize: TYPE.meta, color: MC.muted, fontFamily: font }}>{ago(article.pubDate)}</span>
      <button
        onClick={onToggle}
        aria-label={isExpanded ? "Collapse" : "Expand"}
        aria-expanded={isExpanded}
        style={{ ...iconBtn, width: 44, height: 44, marginLeft: "auto" }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={MC.muted} strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round"
          style={{ display: "block", transform: isExpanded ? "rotate(180deg)" : "none" }}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}

function Headline({ article, isDismissed, clamp }) {
  return (
    <a
      href={article.link} target="_blank" rel="noreferrer"
      style={{ display: "block", minHeight: 44, padding: "0 16px 8px", textDecoration: "none" }}>
      <span style={{
        fontFamily: "'Bitter', Georgia, serif",
        fontSize: TYPE.title, lineHeight: 1.4, fontWeight: 600,
        color: isDismissed ? MC.muted : MC.bright,
        textDecoration: isDismissed ? "line-through" : "none",
        display: clamp ? "-webkit-box" : "block",
        WebkitLineClamp: clamp ? 3 : "unset",
        WebkitBoxOrient: "vertical", overflow: clamp ? "hidden" : "visible",
      }}>
        {article.title}
      </span>
    </a>
  );
}

// ── Feed article card ────────────────────────────────────────────────────────
function MobileFeedCard({ article, isDismissed, isExpanded, summary, isSummarizing, summaryError,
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

// ── Digest article card ──────────────────────────────────────────────────────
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

// ── Digest tab ───────────────────────────────────────────────────────────────
function MobileDigestView({ digest, createdAt, loading, dismissed, blocked, summaries, summarizing, summaryErrors, expandedId,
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

// ── Sources management tab ───────────────────────────────────────────────────
function MobileSourcesView({ sources, srcStatus, onRemove, onReorder, blocked, onUnblock,
                             showAdd, setShowAdd, newName, setNewName,
                             newUrl, setNewUrl, onAdd, onRefresh }) {
  const blockedList = [...blocked].sort();
  return (
    <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
      {/* Source list */}
      {sources.map((src, idx) => (
        <div key={src.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "15px 16px", borderBottom: `1px solid ${MC.border}`, background: MC.surf }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: src.color, flexShrink: 0 }} />
          <span style={{ fontSize: TYPE.body, color: MC.text, flex: 1, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>{src.name}</span>
          {srcStatus[src.id] === "error" && (
            <span style={{ fontSize: TYPE.label, color: MC.red, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>err</span>
          )}
          <div style={{ display: "flex", gap: 2 }}>
            <button
              onClick={() => idx > 0 && onReorder(src.id, sources[idx - 1].id)}
              disabled={idx === 0}
              aria-label="Move source up"
              style={{ ...iconBtn, width: 44, height: 44, fontSize: 16, color: idx === 0 ? MC.border : MC.muted, opacity: idx === 0 ? 0.3 : 1 }}
            >↑</button>
            <button
              onClick={() => idx < sources.length - 1 && onReorder(src.id, sources[idx + 1].id)}
              disabled={idx === sources.length - 1}
              aria-label="Move source down"
              style={{ ...iconBtn, width: 44, height: 44, fontSize: 16, color: idx === sources.length - 1 ? MC.border : MC.muted, opacity: idx === sources.length - 1 ? 0.3 : 1 }}
            >↓</button>
            <button onClick={() => onRemove(src.id)} aria-label={`Remove ${src.name}`}
              style={{ ...iconBtn, width: 44, height: 44, color: MC.muted, fontSize: 18, fontFamily: "inherit" }}>
              ×
            </button>
          </div>
        </div>
      ))}

      {/* Actions */}
      <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: 8 }}>
        {showAdd ? (
          <>
            <input className="nd-inp" style={mInput} placeholder="Source name" value={newName} onChange={e => setNewName(e.target.value)} />
            <input className="nd-inp" style={mInput} placeholder="RSS feed URL" value={newUrl} onChange={e => setNewUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && onAdd()} />
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={onAdd} style={{ ...mBtn, flex: 1, color: MC.accent, borderColor: "rgba(232,135,75,0.4)", background: "rgba(232,135,75,0.08)" }}>
                Add feed
              </button>
              <button onClick={() => { setShowAdd(false); setNewName(""); setNewUrl(""); }}
                style={{ ...mBtn, width: "auto", padding: "12px 16px", color: MC.muted }}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <button onClick={() => setShowAdd(true)} style={{ ...mBtn, color: MC.accent, borderColor: "rgba(232,135,75,0.3)" }}>
              + Add RSS source
            </button>
            <button onClick={onRefresh} style={mBtn}>
              ↻ Refresh all feeds
            </button>
          </>
        )}
      </div>

      {/* Blocked domains */}
      {blockedList.length > 0 && (
        <div style={{ padding: "0 16px 16px" }}>
          <div style={{ fontSize: TYPE.label, color: MC.red, letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 8, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>
            ⊘ Blocked domains
          </div>
          {blockedList.map(domain => (
            <div key={domain} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 13px", background: MC.surf, borderRadius: 8, marginBottom: 6, border: `1px solid ${MC.border}` }}>
              <span style={{ flex: 1, fontSize: TYPE.body, color: MC.text, fontFamily: "'Noto Sans Nabataean', sans-serif" }}>{domain}</span>
              <button onClick={() => onUnblock(domain)}
                style={{ background: "none", border: "1px solid rgba(240,106,106,0.35)", color: MC.red, fontFamily: "'Noto Sans Nabataean', sans-serif", fontSize: TYPE.meta, minHeight: 44, padding: "5px 12px", borderRadius: 6, cursor: "pointer" }}>
                Unblock
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Shuffle icon ─────────────────────────────────────────────────────────────
function ShuffleIcon({ color }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="16 3 21 3 21 8" />
      <line x1="4" y1="20" x2="21" y2="3" />
      <polyline points="21 16 21 21 16 21" />
      <line x1="15" y1="15" x2="21" y2="21" />
      <line x1="4" y1="4" x2="9" y2="9" />
    </svg>
  );
}

// ── Bottom navigation icons ──────────────────────────────────────────────────
function FeedIcon({ active }) {
  const c = active ? MC.accent : MC.muted;
  return (
    <svg width="18" height="14" viewBox="0 0 18 14" fill="none">
      <rect x="0" y="0"   width="18" height="2.5" rx="1.25" fill={c} />
      <rect x="0" y="5.5" width="18" height="2.5" rx="1.25" fill={c} opacity="0.65" />
      <rect x="0" y="11"  width="11" height="2.5" rx="1.25" fill={c} opacity="0.35" />
    </svg>
  );
}
function DigestIcon({ active }) {
  const c = active ? MC.accent : MC.muted;
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
      <polygon points="8,1 9.8,6.2 15.5,6.2 10.8,9.5 12.6,14.7 8,11.4 3.4,14.7 5.2,9.5 0.5,6.2 6.2,6.2" fill={c} />
    </svg>
  );
}
function SourcesIcon({ active }) {
  const c = active ? MC.accent : MC.muted;
  return (
    <svg width="18" height="14" viewBox="0 0 18 14" fill="none">
      <circle cx="2" cy="2"  r="1.75" fill={c} />
      <rect x="5.5" y="0.6"  width="12.5" height="2.8" rx="1.4" fill={c} opacity="0.6" />
      <circle cx="2" cy="7"  r="1.75" fill={c} opacity="0.7" />
      <rect x="5.5" y="5.6"  width="12.5" height="2.8" rx="1.4" fill={c} opacity="0.42" />
      <circle cx="2" cy="12" r="1.75" fill={c} opacity="0.4" />
      <rect x="5.5" y="10.6" width="8"   height="2.8" rx="1.4" fill={c} opacity="0.25" />
    </svg>
  );
}

// ── Bottom tab bar ───────────────────────────────────────────────────────────
function MobileBottomNav({ tab, onTab }) {
  const tabs = [
    { id: "feed",    label: "Feed",    Icon: FeedIcon },
    { id: "digest",  label: "Digest",  Icon: DigestIcon },
    { id: "sources", label: "Sources", Icon: SourcesIcon },
  ];
  return (
    <nav style={{
      display: "flex", flexShrink: 0,
      background: MC.surf, borderTop: `1px solid ${MC.border}`,
      paddingBottom: "max(env(safe-area-inset-bottom, 0px), 10px)",
    }}>
      {tabs.map(({ id, label, Icon }) => (
        <button key={id} onClick={() => onTab(id)}
          aria-current={tab === id ? "page" : undefined}
          style={{
            flex: 1, height: 56, minHeight: 44,
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4,
            background: "transparent", border: "none", cursor: "pointer",
            color: tab === id ? MC.accent : MC.muted, transition: "color 0.15s",
          }}>
          <Icon active={tab === id} />
          <span style={{ fontSize: TYPE.label, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "'Noto Sans Nabataean', sans-serif" }}>
            {label}
          </span>
        </button>
      ))}
    </nav>
  );
}

// ── Root mobile component ────────────────────────────────────────────────────
// Receives all state + handler props from the parent NewsDesk component.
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
