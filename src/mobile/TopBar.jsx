import { MC, TYPE } from "../mobileTheme.js";
import { ShuffleIcon } from "./icons.jsx";
import { iconBtn } from "./styles.js";

export default function MobileTopBar({ tab, unreadCount, fetching, onRefresh, digestLoading, onRegenerate,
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
