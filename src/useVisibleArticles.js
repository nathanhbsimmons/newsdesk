import { useMemo } from "react";
import { getDomain, isEnglish, isWithinWindow, orderArticles } from "./utils.js";

const PAYWALL_DOMAINS = ["bloomberg.com"];
const isPaywalled = (a) => PAYWALL_DOMAINS.some(d => (a.link || "").includes(d));

// The one place that decides which articles are shown. Both layouts, the unread
// counts, shuffle and the digest all read from here, so they cannot disagree.
export function useVisibleArticles({ articles, dismissed, blocked, activeSrc, showDismissed, shuffledIds }) {
  // The costly checks run once per article, and only when these inputs change.
  const eligible = useMemo(() => articles.filter(a =>
    !dismissed.has(a.id) &&
    !blocked.has(getDomain(a.link)) &&
    !isPaywalled(a) &&
    isEnglish(a.title + " " + (a.excerpt || ""))
  ), [articles, dismissed, blocked]);

  // Age limits depend on the current time, so they are applied on every render.
  const allSources = eligible.filter(a => isWithinWindow(a.pubDate, null));
  const bySource = new Map();
  for (const a of eligible) {
    if (!isWithinWindow(a.pubDate, a.sourceId)) continue;
    if (!bySource.has(a.sourceId)) bySource.set(a.sourceId, []);
    bySource.get(a.sourceId).push(a);
  }
  const forSource = (id) => bySource.get(id) ?? [];

  let visible;
  if (showDismissed)  visible = articles.filter(a => dismissed.has(a.id));
  else if (activeSrc) visible = forSource(activeSrc);
  else                visible = orderArticles(allSources, { shuffledIds });

  return {
    visible,
    allSources,
    countFor: (id) => (id ? forSource(id) : allSources).length,
  };
}
