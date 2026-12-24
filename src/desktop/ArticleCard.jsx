import { useState } from "react";
import { ago } from "../utils.js";
import LikeDislikeButtons from "./LikeDislikeButtons.jsx";
import { BlockIcon } from "./icons.jsx";
import { C, actionBtn } from "./styles.js";

export default function ArticleCard({ article, isDismissed, isExpanded, summary, isSummarizing, summaryError, isLiked, isDisliked, onToggle, onSummarize, onDismiss, onUndismiss, onBlock, onLike, onDislike, onUnlike, onUndislike }) {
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
