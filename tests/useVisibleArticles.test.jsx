import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useVisibleArticles } from "../src/useVisibleArticles.js";

const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
const article = (id, over = {}) => ({
  id, sourceId: "a", title: `Title ${id}`, excerpt: "", link: `https://example.com/${id}`, pubDate: daysAgo(1), ...over,
});
const run = (articles, view = {}) => renderHook((props) => useVisibleArticles(props), {
  initialProps: {
    articles, dismissed: new Set(), blocked: new Set(),
    activeSrc: null, showDismissed: false, shuffledIds: null, ...view,
  },
});
const ids = (list) => list.map(a => a.id);

afterEach(() => vi.restoreAllMocks());

describe("useVisibleArticles", () => {
  const ok = article("ok");

  it.each([
    ["dismissed", article("x"), { dismissed: new Set(["x"]) }],
    ["from a blocked domain", article("x", { link: "https://www.spam.com/1" }), { blocked: new Set(["spam.com"]) }],
    ["paywalled", article("x", { link: "https://www.bloomberg.com/1" }), {}],
    ["not in English", article("x", { title: "Привет мир" }), {}],
    ["older than 14 days", article("x", { pubDate: daysAgo(15) }), {}],
  ])("hides an article that is %s from the list, the count and the digest pool", (_why, hidden, view) => {
    const { result } = run([ok, hidden], view);
    expect(ids(result.current.visible)).toEqual(["ok"]);
    expect(ids(result.current.allSources)).toEqual(["ok"]);
    expect(result.current.countFor(null)).toBe(1);
  });

  it("shows a single source for 30 days, and only that source", () => {
    const { result } = run([
      ok, article("older", { pubDate: daysAgo(15) }), article("ancient", { pubDate: daysAgo(31) }),
      article("other", { sourceId: "b" }),
    ], { activeSrc: "a" });
    expect(ids(result.current.visible)).toEqual(["ok", "older"]);
    expect(result.current.countFor("a")).toBe(2);
    expect(result.current.countFor("b")).toBe(1);
    expect(result.current.countFor("empty")).toBe(0);
    expect(result.current.countFor(null)).toBe(2);
  });

  it("shows every dismissed article in the dismissed view, whatever else would hide it", () => {
    const { result } = run([ok, article("x", { link: "https://bloomberg.com/1", pubDate: daysAgo(90) })],
      { dismissed: new Set(["x"]), showDismissed: true });
    expect(ids(result.current.visible)).toEqual(["x"]);
  });

  it("applies the shuffled order to all sources", () => {
    const list = [article("1"), article("2", { sourceId: "b" }), article("3", { sourceId: "c" })];
    expect(ids(run(list, { shuffledIds: ["3", "1", "2"] }).result.current.visible)).toEqual(["3", "1", "2"]);
  });

  // The language check scans every excerpt. Repeating it per source, on every
  // keystroke, took about 180 ms with 20 sources.
  it("checks each article's language once, and not again until the articles change", () => {
    const spy = vi.spyOn(String.prototype, "match");
    const list = [article("1"), article("2", { sourceId: "b" }), article("3", { sourceId: "c" })];
    const { result, rerender } = run(list);
    ["a", "b", "c", null].forEach(id => result.current.countFor(id));
    const scans = () => spy.mock.contexts.filter(s => String(s).startsWith("Title")).length;
    const first = scans();
    expect(first).toBeLessThanOrEqual(list.length * 2); // letters + diacritics
    expect(first).toBeGreaterThan(0);
    const props = { articles: list, dismissed: new Set(), blocked: new Set(), activeSrc: null, showDismissed: false, shuffledIds: null };
    rerender(props);
    const second = scans();
    rerender({ ...props, activeSrc: "a" });
    expect(scans()).toBe(second);
  });
});
