import { useState } from "react";
import { SignalFull, SignalLow } from "./icons.jsx";
import { C, actionBtn } from "./styles.js";

export default function LikeDislikeButtons({ isLiked, isDisliked, onLike, onDislike, onUnlike, onUndislike }) {
  const [hov, setHov] = useState(null);

  const likeColor    = isLiked    ? "#4ade80" : hov === "like"    ? "#4ade80" : C.muted;
  const dislikeColor = isDisliked ? "#e05252" : hov === "dislike" ? "#e05252" : C.muted;

  return (
    <div style={{ display:"flex", gap:3 }}>
      <button
        onClick={isLiked ? onUnlike : onLike}
        onMouseEnter={() => setHov("like")} onMouseLeave={() => setHov(null)}
        title={isLiked ? "Remove like" : "Like — trains your digest"}
        style={{
          ...actionBtn,
          display:"flex", alignItems:"center", justifyContent:"center",
          borderColor: isLiked ? "rgba(74,222,128,0.4)" : hov === "like" ? "rgba(74,222,128,0.3)" : "transparent",
          background:  isLiked ? "rgba(74,222,128,0.08)" : "none",
          padding:"5px 8px",
        }}>
        <SignalFull color={likeColor} />
      </button>
      <button
        onClick={isDisliked ? onUndislike : onDislike}
        onMouseEnter={() => setHov("dislike")} onMouseLeave={() => setHov(null)}
        title={isDisliked ? "Remove dislike" : "Dislike — trains your digest"}
        style={{
          ...actionBtn,
          display:"flex", alignItems:"center", justifyContent:"center",
          borderColor: isDisliked ? "rgba(224,82,82,0.4)" : hov === "dislike" ? "rgba(224,82,82,0.3)" : "transparent",
          background:  isDisliked ? "rgba(224,82,82,0.08)" : "none",
          padding:"5px 8px",
        }}>
        <SignalLow color={dislikeColor} />
      </button>
    </div>
  );
}
