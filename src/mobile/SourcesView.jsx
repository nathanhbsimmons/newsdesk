import { MC, TYPE } from "../mobileTheme.js";
import { mInput, mBtn, iconBtn } from "./styles.js";

export default function MobileSourcesView({ sources, srcStatus, onRemove, onReorder, blocked, onUnblock,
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
