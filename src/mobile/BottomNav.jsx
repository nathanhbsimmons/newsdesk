import { MC, TYPE } from "../mobileTheme.js";
import { FeedIcon, DigestIcon, SourcesIcon } from "./icons.jsx";

export default function MobileBottomNav({ tab, onTab }) {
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
