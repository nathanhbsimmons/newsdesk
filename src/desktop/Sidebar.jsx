import { useState } from "react";
import GhostBtn from "./GhostBtn.jsx";
import NavItem from "./NavItem.jsx";
import { C, btnBase, inputSt } from "./styles.js";

export default function Sidebar({
  sources, srcStatus, dismissed, blocked, countFor,
  activeSrc, setActiveSrc, showDismissed, setShowDismissed,
  showDigest, setShowDigest, showBlocked, setShowBlocked,
  showAdd, setShowAdd, newName, setNewName, newUrl, setNewUrl,
  onOpenDigest, onAddSource, onRemoveSource, onReorderSource, onRefresh,
}) {
  const [dragSrcId, setDragSrcId]   = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  return (
    <aside style={{ width:230, minWidth:230, background:C.surface, borderRight:`1px solid ${C.border}`, display:"flex", flexDirection:"column", overflow:"hidden" }}>
      <div style={{ padding:"18px 16px 16px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:12 }}>
        <img src="/favicon.svg" alt="" width="36" height="36" style={{ opacity:0.9, flexShrink:0 }} />
        <div>
          <div style={{ fontSize:21, color:C.bright, fontWeight:600, letterSpacing:"-0.03em", lineHeight:1 }}>NewsDesk</div>
          <div style={{ fontSize:9, color:C.accent, letterSpacing:"0.18em", textTransform:"uppercase", marginTop:5 }}>▸ RSS Feed</div>
        </div>
      </div>

      <nav style={{ padding:"10px 8px", flex:1, overflowY:"auto" }}>
        {/* Digest */}
        <NavItem
          active={showDigest}
          onClick={onOpenDigest}
          color="#a78bfa" label="✦ Top 5 Digest" count={null} isSpecial
        />
        <div style={{ height:1, background:C.border, margin:"6px 8px" }} />
        <NavItem
          active={!activeSrc && !showDismissed && !showDigest && !showBlocked}
          onClick={() => { setActiveSrc(null); setShowDismissed(false); setShowDigest(false); setShowBlocked(false); }}
          color={C.accent} label="All sources" count={countFor(null)} isAll
        />
        <div style={{ height:1, background:C.border, margin:"6px 8px" }} />
        {sources.map(src => (
          <div
            key={src.id}
            onDragOver={e => { e.preventDefault(); setDragOverId(src.id); }}
            onDrop={e => { e.preventDefault(); onReorderSource(dragSrcId, src.id); setDragSrcId(null); setDragOverId(null); }}
            onDragEnd={() => { setDragSrcId(null); setDragOverId(null); }}
            style={{
              opacity: dragSrcId === src.id ? 0.35 : 1,
              transition: "opacity 0.1s",
              borderTop: dragOverId === src.id && dragSrcId !== src.id
                ? `2px solid ${C.accent}` : "2px solid transparent",
            }}
          >
            <NavItem
              active={activeSrc === src.id}
              onClick={() => { setActiveSrc(src.id); setShowDismissed(false); setShowDigest(false); setShowBlocked(false); }}
              color={src.color} label={src.name} count={countFor(src.id)}
              error={srcStatus[src.id] === "error"}
              onRemove={() => onRemoveSource(src.id)}
              onDragStart={e => { setDragSrcId(src.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", src.id); }}
            />
          </div>
        ))}
        <div style={{ height:1, background:C.border, margin:"6px 8px" }} />
        <NavItem
          active={showDismissed}
          onClick={() => { setShowDismissed(true); setActiveSrc(null); setShowDigest(false); setShowBlocked(false); }}
          color={C.muted} label="Dismissed" count={dismissed.size}
        />
        {blocked.size > 0 && (
          <NavItem
            active={showBlocked}
            onClick={() => { setShowBlocked(true); setShowDismissed(false); setActiveSrc(null); setShowDigest(false); }}
            color={C.red} label="Blocked" count={blocked.size}
          />
        )}
      </nav>

      <div style={{ padding:"10px 8px", borderTop:`1px solid ${C.border}`, display:"flex", flexDirection:"column", gap:6 }}>
        {showAdd ? (
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            <input className="nd-inp" style={inputSt} placeholder="Source name" value={newName} onChange={e => setNewName(e.target.value)} />
            <input className="nd-inp" style={inputSt} placeholder="RSS feed URL" value={newUrl} onChange={e => setNewUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && onAddSource()} />
            <div style={{ display:"flex", gap:5 }}>
              <button onClick={onAddSource} style={{ ...btnBase, flex:1, color:C.accent, borderColor:"rgba(232,135,75,0.4)", background:"rgba(232,135,75,0.1)" }}>Add feed</button>
              <button onClick={() => { setShowAdd(false); setNewName(""); setNewUrl(""); }} style={{ ...btnBase, color:C.muted }}>✕</button>
            </div>
          </div>
        ) : (
          <GhostBtn onClick={() => setShowAdd(true)} label="+ Add RSS source" />
        )}
        <GhostBtn onClick={onRefresh} label="↻ Refresh all feeds" />
      </div>
    </aside>
  );
}
