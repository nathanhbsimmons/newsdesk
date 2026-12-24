import { MC, TYPE } from "../mobileTheme.js";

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

export default function MobileSourcePills({ sources, activeSrc, showDismissed, countFor, onSelect }) {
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
