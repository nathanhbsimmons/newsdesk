import { C, btnBase } from "./styles.js";

export default function TopBar({
  sources, articles, dismissed, fetching, countFor,
  activeSrc, showDismissed, showDigest, showBlocked,
  digest, digestLoading, canShuffle,
  onRunDigest, onShuffle, onClearDismissed,
}) {
  return (
    <div style={{ padding:"12px 20px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
      {showDigest ? (
        <>
          <span style={{ fontSize:11, color:"#a78bfa", background:"rgba(167,139,250,0.12)", border:"1px solid rgba(167,139,250,0.3)", padding:"3px 12px", borderRadius:20 }}>
            ✦ Top 5 Digest
          </span>
          {!digestLoading && digest && (
            <button onClick={onRunDigest} style={{ ...btnBase, fontSize:10, color:C.muted, padding:"2px 8px" }}>↻ Regenerate</button>
          )}
        </>
      ) : showBlocked ? (
        <span style={{ fontSize:11, color:C.red, background:"rgba(224,82,82,0.1)", border:`1px solid rgba(224,82,82,0.3)`, padding:"3px 12px", borderRadius:20 }}>
          ⊘ Blocked domains
        </span>
      ) : (
        <>
          <span style={{ fontSize:11, color:C.bright, background:"rgba(232,135,75,0.15)", border:"1px solid rgba(232,135,75,0.3)", padding:"3px 12px", borderRadius:20 }}>
            {fetching && articles.length === 0 ? "loading…" : `${countFor(activeSrc)} unread`}
          </span>
          {activeSrc && <span style={{ fontSize:11, color: sources.find(s => s.id === activeSrc)?.color }}>/ {sources.find(s => s.id === activeSrc)?.name}</span>}
          {showDismissed && <span style={{ fontSize:11, color:C.muted }}>/ Dismissed</span>}
          {fetching && articles.length > 0 && <span style={{ fontSize:10, color:C.muted, animation:"pulse 1.2s ease-in-out infinite" }}>refreshing…</span>}
          {!activeSrc && !showDismissed && (
            <button onClick={onShuffle} disabled={!canShuffle} style={{ ...btnBase, fontSize:10, color:C.accent, padding:"2px 10px" }}>
              🔀 Shuffle
            </button>
          )}
        </>
      )}
      {showDismissed && dismissed.size > 0 && (
        <button onClick={onClearDismissed} style={{ ...btnBase, fontSize:10, color:C.red, borderColor:"rgba(224,82,82,0.3)", padding:"2px 8px" }}>
          Clear all
        </button>
      )}
      <span style={{ marginLeft:"auto", fontSize:10, color:C.muted }}>articles persist until dismissed</span>
    </div>
  );
}
