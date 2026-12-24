import { useState } from "react";
import { ago } from "../utils.js";
import LikeDislikeButtons from "./LikeDislikeButtons.jsx";
import { BlockIcon } from "./icons.jsx";
import { C, actionBtn } from "./styles.js";

function DigestCard({ rank, pick, isExpanded, summary, isSummarizing, summaryError, isLiked, isDisliked, onToggle, onSummarize, onDismiss, onBlock, onLike, onDislike, onUnlike, onUndislike }) {
  const { article, reason } = pick;
  const [hov, setHov] = useState(false);
  const [btnHov, setBtnHov] = useState(null);

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ background:C.surface, borderRadius:8, marginBottom:10, overflow:"hidden", border:`1px solid ${hov ? "#2a2f42" : C.border}`, transition:"border-color 0.15s" }}
    >
      <div onClick={onToggle} style={{ padding:"14px 16px 8px", cursor:"pointer" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:9 }}>
          <span style={{ fontSize:13, fontWeight:600, color:"#a78bfa", minWidth:22 }}>#{rank}</span>
          <span style={{
            fontSize:9, padding:"2px 8px", borderRadius:3, letterSpacing:"0.08em",
            textTransform:"uppercase", fontWeight:500,
            color: article.sourceColor, background:`${article.sourceColor}18`, border:`1px solid ${article.sourceColor}30`,
          }}>
            {article.sourceName}
          </span>
          <span style={{ fontSize:10, color:"#4a5268" }}>{ago(article.pubDate)}</span>
          <span style={{ marginLeft:"auto", fontSize:10, color:"#4a5268" }}>{isExpanded ? "▲" : "▼"}</span>
        </div>
        <div style={{ fontFamily:"'Bitter',Georgia,serif", fontSize:15, lineHeight:1.4, fontWeight:600, color:C.bright, marginBottom:7 }}>
          {article.title}
        </div>
        <div style={{ fontSize:11, color:"#a78bfa", lineHeight:1.55, fontStyle:"italic" }}>
          {reason}
        </div>
      </div>

      {isExpanded && article.excerpt && (
        <div style={{ padding:"0 16px 10px", fontSize:12, color:"#5d6680", lineHeight:1.75 }}>
          {article.excerpt}
        </div>
      )}

      {summary && (
        <div style={{ margin:"0 16px 12px", padding:"10px 12px", background:"rgba(232,135,75,0.06)", border:"1px solid rgba(232,135,75,0.2)", borderRadius:6 }}>
          <div style={{ fontSize:9, color:"#e8874b", textTransform:"uppercase", letterSpacing:"0.14em", marginBottom:5 }}>▸ AI Summary</div>
          <div style={{ fontSize:12, color:C.text, lineHeight:1.7 }}>{summary}</div>
        </div>
      )}

      {summaryError && (
        <div role="alert" style={{ padding:"0 16px 8px", fontSize:11, color:C.red, lineHeight:1.5 }}>{summaryError}</div>
      )}

      <div style={{ padding:"6px 16px 12px", display:"flex", gap:6, alignItems:"center" }}>
        <a href={article.link} target="_blank" rel="noreferrer"
          onMouseEnter={() => setBtnHov("read")} onMouseLeave={() => setBtnHov(null)}
          style={{ ...actionBtn, color:C.text, borderColor: btnHov === "read" ? C.text : C.border, textDecoration:"none" }}>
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
      </div>
    </div>
  );
}

export default function DigestPanel({ digest, createdAt, loading, dismissed, summaries, summarizing, summaryErrors, expandedId, likedIds, dislikedIds, onToggle, onSummarize, onDismiss, onBlock, onLike, onDislike, onUnlike, onUndislike }) {
  if (loading) {
    return (
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:220, gap:12 }}>
        <span style={{ width:16, height:16, borderRadius:"50%", border:"2px solid #1e2230", borderTopColor:"#a78bfa", display:"inline-block", animation:"spin 0.7s linear infinite" }} />
        <span style={{ fontSize:12, color:"#4a5268" }}>asking Claude to pick the best stories…</span>
      </div>
    );
  }
  if (!digest) return null;
  if (digest.length === 0) {
    return <div style={{ textAlign:"center", padding:60, color:"#4a5268", fontSize:12 }}>Could not generate digest. Try refreshing feeds first.</div>;
  }
  const visible = digest.filter(pick => !dismissed.has(pick.article.id));
  if (visible.length === 0) {
    return <div style={{ textAlign:"center", padding:60, color:"#4a5268", fontSize:12 }}>All digest articles dismissed.</div>;
  }
  return (
    <div>
      <div style={{ marginBottom:18, padding:"10px 14px", background:"rgba(167,139,250,0.06)", border:"1px solid rgba(167,139,250,0.18)", borderRadius:8 }}>
        <div style={{ fontSize:9, color:"#a78bfa", letterSpacing:"0.18em", textTransform:"uppercase", marginBottom:4 }}>▸ AI-curated · top 5 from {new Date(createdAt ?? Date.now()).toLocaleDateString("en-US", { month:"short", day:"numeric" })}</div>
        <div style={{ fontSize:11, color:"#4a5268", lineHeight:1.6 }}>Claude ranked these as the stories most likely to catch your attention right now.</div>
      </div>
      {visible.map((pick, i) => (
        <DigestCard
          key={pick.article.id}
          rank={i + 1}
          pick={pick}
          isExpanded={expandedId === pick.article.id}
          summary={summaries[pick.article.id]}
          isSummarizing={summarizing[pick.article.id]}
          summaryError={summaryErrors[pick.article.id]}
          isLiked={likedIds?.has(pick.article.id)}
          isDisliked={dislikedIds?.has(pick.article.id)}
          onToggle={() => onToggle(pick.article.id)}
          onSummarize={() => onSummarize(pick.article)}
          onDismiss={() => onDismiss(pick.article.id)}
          onBlock={() => onBlock(pick.article.link)}
          onLike={() => onLike(pick.article)}
          onDislike={() => onDislike(pick.article)}
          onUnlike={() => onUnlike(pick.article.id)}
          onUndislike={() => onUndislike(pick.article.id)}
        />
      ))}
    </div>
  );
}
