import { useState } from "react";
import { MC, TYPE } from "../mobileTheme.js";
import { ago } from "../utils.js";
import LoadingDots from "./LoadingDots.jsx";
import { ThumbIcon } from "./icons.jsx";
import { iconBtn } from "./styles.js";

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

export function CardActions({ isDismissed, summary, isSummarizing, summaryError, isLiked, isDisliked,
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

export function AiSummary({ text }) {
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

export function CardHeader({ article, rank, isExpanded, onToggle }) {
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

export function Headline({ article, isDismissed, clamp }) {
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
