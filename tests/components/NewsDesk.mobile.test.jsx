// NewsDesk rendered at iPhone width: state and persistence as seen through the mobile UI.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import NewsDesk from "../../src/NewsDesk.jsx";

const HOUR = 3_600_000;
const SOURCES = [
  { id: "one", name: "Source One", url: "https://one.test/feed", color: "#4FC3F7" },
  { id: "two", name: "Source Two", url: "https://two.test/feed", color: "#66BB6A" },
  { id: "three", name: "Source Three", url: "https://three.test/feed", color: "#EF5350" },
];
const item = (title, link, hoursAgo) => ({
  title, link, guid: link, description: `Excerpt for ${title}`,
  pubDate: new Date(Date.now() - hoursAgo * HOUR).toISOString(),
});
const FEED_ONE = [
  item("Alpha Story", "https://alpha.test/1", 1),
  item("Beta Story", "https://beta.test/2", 2),
  item("Bloomberg Item", "https://www.bloomberg.com/3", 3),
];

const json = (body, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(body) });
let digestReply, summaryReply;
function stubFetch() {
  vi.stubGlobal("fetch", vi.fn((url) => {
    if (url === "/api/prefs") return json({ status: "ok", data: null });
    if (url === "/api/digest") return digestReply();
    if (url === "/api/summarize") return summaryReply();
    return json({ status: "ok", items: url.includes("one.test") ? FEED_ONE : [] });
  }));
}
const callsTo = (path) => fetch.mock.calls.filter(([u]) => u.startsWith(path));
const stored = (key) => JSON.parse(localStorage.getItem(key));
const setWidth = (value) =>
  Object.defineProperty(window, "innerWidth", { value, writable: true, configurable: true });

beforeEach(() => {
  setWidth(375);
  localStorage.clear();
  localStorage.setItem("nd-sources", JSON.stringify(SOURCES));
  digestReply = () => json({ picks: [{ index: 1, reason: "Worth it" }] });
  summaryReply = () => json({ summary: "Short summary." });
  stubFetch();
});
afterEach(() => {
  setWidth(1024);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("Mobile filtering", () => {
  it("hides paywalled articles and shows a badge that matches the list", async () => {
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    await screen.findByText(/\d+ unread/);
    expect(screen.queryByText("Bloomberg Item")).not.toBeInTheDocument();
    expect(screen.getByText(/\d+ unread/).textContent)
      .toBe(`${screen.getAllByLabelText("Like").length} unread`);
  });

  it("does not send hidden articles to the digest", async () => {
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getByText("Digest"));
    await waitFor(() => expect(callsTo("/api/digest").length).toBe(1));
    const sent = JSON.parse(callsTo("/api/digest")[0][1].body).articles.map(a => a.title);
    expect(sent).toEqual(["Alpha Story", "Beta Story"]);
  });
});
