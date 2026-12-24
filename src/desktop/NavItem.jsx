import { useState } from "react";
import { GripIcon } from "./icons.jsx";

export default function NavItem({ active, onClick, color, label, count, isAll, isSpecial, error, onRemove, onDragStart }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display:"flex", alignItems:"center", gap:8, padding:"7px 8px",
        borderRadius:6, cursor:"pointer", marginBottom:2,
        background: active
          ? isSpecial ? "rgba(167,139,250,0.1)" : "rgba(232,135,75,0.1)"
          : hov ? "rgba(255,255,255,0.035)" : "transparent",
        transition:"background 0.15s",
      }}
    >
      {onDragStart && (
        <span
          draggable
          onDragStart={onDragStart}
          onClick={e => e.stopPropagation()}
          title="Drag to reorder"
          style={{
            color: hov ? "#4a5268" : "transparent",
            transition: "color 0.15s",
            cursor: "grab",
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            marginLeft: -2,
          }}
        >
          <GripIcon />
        </span>
      )}
      <span style={{ width:7, height:7, borderRadius:"50%", background:color, flexShrink:0 }} />
      <span style={{ fontSize:12, color: active ? (isSpecial ? "#a78bfa" : "#e8874b") : "#c8cdd8", flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
        {label}
      </span>
      {error
        ? <span style={{ fontSize:9, color:"#e05252", flexShrink:0 }}>err</span>
        : count != null && (
          <span style={{
            fontSize:10, padding:"1px 7px", borderRadius:10, flexShrink:0,
            color: count > 0 ? "#e8874b" : "#4a5268",
            background: count > 0 ? "rgba(232,135,75,0.15)" : "rgba(255,255,255,0.05)",
          }}>
            {count}
          </span>
        )
      }
      {onRemove && hov && (
        <button
          onClick={e => { e.stopPropagation(); onRemove(); }}
          style={{ background:"none", border:"none", color:"#e05252", cursor:"pointer", fontSize:14, padding:"0 2px", lineHeight:1 }}
        >×</button>
      )}
    </div>
  );
}
