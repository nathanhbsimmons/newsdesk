export default function BlockedPanel({ blocked, onUnblock }) {
  const domains = [...blocked].sort();
  if (domains.length === 0) {
    return <div style={{ textAlign:"center", padding:60, color:"#4a5268", fontSize:12 }}>No blocked domains.</div>;
  }
  return (
    <div>
      <div style={{ marginBottom:14, padding:"10px 14px", background:"rgba(224,82,82,0.06)", border:"1px solid rgba(224,82,82,0.18)", borderRadius:8 }}>
        <div style={{ fontSize:9, color:"#e05252", letterSpacing:"0.18em", textTransform:"uppercase", marginBottom:4 }}>▸ Blocked domains</div>
        <div style={{ fontSize:11, color:"#4a5268", lineHeight:1.6 }}>Articles from these domains are hidden. Click Unblock to restore them.</div>
      </div>
      {domains.map(domain => (
        <div key={domain} style={{ display:"flex", alignItems:"center", gap:10, padding:"11px 14px", background:"#12151c", borderRadius:7, marginBottom:6, border:"1px solid #1e2230" }}>
          <span style={{ flex:1, fontSize:12, color:"#c8cdd8", fontFamily:"'Noto Sans Nabataean',sans-serif" }}>{domain}</span>
          <button onClick={() => onUnblock(domain)}
            style={{ background:"none", border:"1px solid rgba(224,82,82,0.35)", color:"#e05252", fontFamily:"'Noto Sans Nabataean',sans-serif", fontSize:10, padding:"4px 10px", borderRadius:4, cursor:"pointer" }}>
            Unblock
          </button>
        </div>
      ))}
    </div>
  );
}
