import { MC } from "../mobileTheme.js";

export function ThumbIcon({ down = false, color, filled }) {
  return (
    <svg data-icon={down ? "thumb-down" : "thumb-up"} width="18" height="18" viewBox="0 0 24 24"
      fill={filled ? color : "none"} fillOpacity={0.25} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      style={{ display: "block", transform: down ? "rotate(180deg)" : "none" }}>
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </svg>
  );
}

export function ShuffleIcon({ color }) {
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

export function FeedIcon({ active }) {
  const c = active ? MC.accent : MC.muted;
  return (
    <svg width="18" height="14" viewBox="0 0 18 14" fill="none">
      <rect x="0" y="0"   width="18" height="2.5" rx="1.25" fill={c} />
      <rect x="0" y="5.5" width="18" height="2.5" rx="1.25" fill={c} opacity="0.65" />
      <rect x="0" y="11"  width="11" height="2.5" rx="1.25" fill={c} opacity="0.35" />
    </svg>
  );
}

export function DigestIcon({ active }) {
  const c = active ? MC.accent : MC.muted;
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
      <polygon points="8,1 9.8,6.2 15.5,6.2 10.8,9.5 12.6,14.7 8,11.4 3.4,14.7 5.2,9.5 0.5,6.2 6.2,6.2" fill={c} />
    </svg>
  );
}

export function SourcesIcon({ active }) {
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
