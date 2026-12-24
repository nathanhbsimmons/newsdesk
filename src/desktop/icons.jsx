export function BlockIcon({ size = 12, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none"
         stroke={color} strokeWidth="1.6" strokeLinecap="round"
         style={{ display:"block", flexShrink:0 }}>
      <circle cx="7" cy="7" r="5.8" />
      <line x1="2.9" y1="2.9" x2="11.1" y2="11.1" />
    </svg>
  );
}

export function SignalFull({ color }) {
  return (
    <svg width="16" height="13" viewBox="0 0 16 13" fill={color} style={{ display:"block" }}>
      <rect x="0"    y="9" width="3"   height="4"  rx="0.5"/>
      <rect x="4.5"  y="6" width="3"   height="7"  rx="0.5"/>
      <rect x="9"    y="3" width="3"   height="10" rx="0.5"/>
      <rect x="13.5" y="0" width="2.5" height="13" rx="0.5"/>
    </svg>
  );
}

export function SignalLow({ color }) {
  return (
    <svg width="16" height="13" viewBox="0 0 16 13" style={{ display:"block" }}>
      <rect x="0"    y="9" width="3"   height="4"  rx="0.5" fill={color}/>
      <rect x="4.5"  y="6" width="3"   height="7"  rx="0.5" fill={color} opacity="0.2"/>
      <rect x="9"    y="3" width="3"   height="10" rx="0.5" fill={color} opacity="0.2"/>
      <rect x="13.5" y="0" width="2.5" height="13" rx="0.5" fill={color} opacity="0.2"/>
    </svg>
  );
}

export function GripIcon() {
  return (
    <svg width="9" height="13" viewBox="0 0 9 13" fill="currentColor" style={{ display:"block" }}>
      <circle cx="2.5" cy="2"   r="1.2"/><circle cx="6.5" cy="2"   r="1.2"/>
      <circle cx="2.5" cy="6.5" r="1.2"/><circle cx="6.5" cy="6.5" r="1.2"/>
      <circle cx="2.5" cy="11"  r="1.2"/><circle cx="6.5" cy="11"  r="1.2"/>
    </svg>
  );
}
