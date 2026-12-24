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

const swipe = (title, dx) => {
  const card = screen.getByText(title).closest("[style*='position: relative']");
  fireEvent.touchStart(card, { touches: [{ clientX: 100, clientY: 0 }] });
  fireEvent.touchMove(card, { touches: [{ clientX: 100 + dx, clientY: 0 }] });
  fireEvent.touchEnd(card);
};
const removeLabels = () => screen.getAllByLabelText(/^Remove Source/).map(b => b.getAttribute("aria-label"));

describe("Undo", () => {
  it("brings back a dismissed article", async () => {
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    swipe("Alpha Story", 120);
    expect(screen.queryByText("Alpha Story")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Undo"));
    expect(screen.getByText("Alpha Story")).toBeInTheDocument();
    expect(stored("nd-dismissed")).toEqual([]);
  });

  it("restores only the latest of several quick dismissals", async () => {
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    swipe("Alpha Story", 120);
    swipe("Beta Story", 120);
    fireEvent.click(screen.getByText("Undo"));
    expect(screen.getByText("Beta Story")).toBeInTheDocument();
    expect(screen.queryByText("Alpha Story")).not.toBeInTheDocument();
    expect(stored("nd-dismissed")).toEqual(["one::https://alpha.test/1"]);
  });

  it("puts a removed source back in its old position and syncs it", async () => {
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getByText("Sources"));
    fireEvent.click(screen.getByLabelText("Remove Source Two"));
    expect(screen.getByRole("status")).toHaveTextContent("Removed Source Two");
    expect(removeLabels()).toEqual(["Remove Source One", "Remove Source Three"]);
    fireEvent.click(screen.getByText("Undo"));
    expect(removeLabels()).toEqual(["Remove Source One", "Remove Source Two", "Remove Source Three"]);
    const posts = callsTo("/api/prefs").filter(([, o]) => o?.method === "POST");
    expect(JSON.parse(posts.at(-1)[1].body).sources.map(s => s.id)).toEqual(["one", "two", "three"]);
  });

  it("restores the dismissed list after Clear all", async () => {
    localStorage.setItem("nd-dismissed", JSON.stringify(["one::https://alpha.test/1"]));
    render(<NewsDesk />);
    await screen.findByText("Beta Story");
    fireEvent.click(screen.getByText("Dismissed"));
    fireEvent.click(screen.getByText("Clear all"));
    expect(stored("nd-dismissed")).toEqual([]);
    fireEvent.click(screen.getByText("Undo"));
    expect(stored("nd-dismissed")).toEqual(["one::https://alpha.test/1"]);
  });
});

describe("Blocking", () => {
  it("hides the domain's articles, and Undo brings them back", async () => {
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getAllByLabelText("More actions")[0]);
    fireEvent.click(screen.getByText("Block alpha.test"));
    expect(screen.queryByText("Alpha Story")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Blocked alpha.test");
    fireEvent.click(screen.getByText("Undo"));
    expect(screen.getByText("Alpha Story")).toBeInTheDocument();
    expect(stored("nd-blocked")).toEqual([]);
  });
});

describe("Blocking from the digest", () => {
  it("removes the pick from the digest too", async () => {
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getByText("Digest"));
    await screen.findByText("Worth it");
    fireEvent.click(screen.getByLabelText("More actions"));
    fireEvent.click(screen.getByText("Block alpha.test"));
    expect(screen.queryByText("Worth it")).not.toBeInTheDocument();
  });
});

describe("Saved summaries and digest", () => {
  const pick = { index: 1, reason: "Older reason", article: {
    id: "one::https://alpha.test/1", sourceId: "one", sourceName: "Source One", sourceColor: "#4FC3F7",
    title: "Alpha Story", link: "https://alpha.test/1", excerpt: "x", pubDate: new Date().toISOString(),
  } };
  const saveDigest = () =>
    localStorage.setItem("nd-digest", JSON.stringify({ createdAt: Date.now(), picks: [pick] }));

  it("keeps a summary after iOS closes the app", async () => {
    const { unmount } = render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getAllByText("✦ AI")[0]);
    await screen.findByText("Short summary.");
    unmount();
    render(<NewsDesk />);
    expect(await screen.findByText("Short summary.")).toBeInTheDocument();
    expect(callsTo("/api/summarize").length).toBe(1);
  });

  it("keeps the digest after iOS closes the app", async () => {
    const { unmount } = render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getByText("Digest"));
    await screen.findByText("Worth it");
    unmount();
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getByText("Digest"));
    expect(screen.getByText("Worth it")).toBeInTheDocument();
    expect(callsTo("/api/digest").length).toBe(1);
  });

  it("keeps only the newest 100 summaries", async () => {
    const old = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`old${i}`, { text: "t", at: i + 1 }]));
    localStorage.setItem("nd-summaries", JSON.stringify(old));
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getAllByText("✦ AI")[0]);
    await screen.findByText("Short summary.");
    const saved = stored("nd-summaries");
    expect(Object.keys(saved).length).toBe(100);
    expect(saved.old0).toBeUndefined();
    expect(saved.old1).toBeDefined();
    expect(saved["one::https://alpha.test/1"].text).toBe("Short summary.");
  });

  it.each([
    ["the network is down", () => Promise.reject(new Error("offline"))],
    ["the server returns an error", () => json({ error: "boom" }, false)],
  ])("keeps the old digest when %s", async (_, reply) => {
    saveDigest();
    digestReply = reply;
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getByText("Digest"));
    fireEvent.click(screen.getByLabelText("Regenerate digest"));
    expect(await screen.findByText("Couldn't update digest")).toBeInTheDocument();
    expect(screen.getByText("Older reason")).toBeInTheDocument();
    expect(stored("nd-digest").picks.length).toBe(1);
  });

  it("explains when the first digest fails, and does not save it", async () => {
    digestReply = () => json({ error: "boom" }, false);
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getByText("Digest"));
    expect(await screen.findByText(/Could not generate digest/)).toBeInTheDocument();
    expect(stored("nd-digest")).toBeNull();
  });

  it.each(["{bad", "null", "[]", '{"a":null}', '{"picks":[null]}'])("still works when saved data is %s", async (raw) => {
    localStorage.setItem("nd-summaries", raw);
    localStorage.setItem("nd-digest", raw);
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getAllByText("✦ AI")[0]);
    expect(await screen.findByText("Short summary.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Digest"));
    expect(await screen.findByText("Worth it")).toBeInTheDocument();
  });

  it("still works when storage is full", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("QuotaExceededError"); });
    render(<NewsDesk />);
    await screen.findByText("Alpha Story");
    fireEvent.click(screen.getAllByText("✦ AI")[0]);
    expect(await screen.findByText("Short summary.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Digest"));
    expect(await screen.findByText("Worth it")).toBeInTheDocument();
  });
});

describe("Reopening the app", () => {
  const START = new Date(2026, 11, 23, 9).getTime();
  const MIN = 60_000;
  const feedCalls = () => callsTo("/api/feed").length;
  const setVisibility = (state) => {
    Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
    fireEvent(document, new Event("visibilitychange"));
  };
  const openAndLoad = async () => {
    const view = render(<NewsDesk />);
    await screen.findByText(/\d+ unread/);
    return view;
  };

  beforeEach(() => vi.useFakeTimers({ toFake: ["Date"], now: START }));
  afterEach(() => { vi.useRealTimers(); delete document.visibilityState; });

  it("refreshes feeds, but not the digest, after 31 minutes", async () => {
    await openAndLoad();
    const before = feedCalls();
    vi.setSystemTime(START + 31 * MIN);
    setVisibility("visible");
    await waitFor(() => expect(feedCalls()).toBe(before * 2));
    expect(callsTo("/api/digest").length).toBe(0);
  });

  it("does nothing after 29 minutes, or when the app is hidden", async () => {
    await openAndLoad();
    const before = feedCalls();
    vi.setSystemTime(START + 29 * MIN);
    setVisibility("visible");
    vi.setSystemTime(START + 60 * MIN);
    setVisibility("hidden");
    await new Promise(r => setTimeout(r, 30));
    expect(feedCalls()).toBe(before);
  });

  it("does not start a second refresh while one is running", async () => {
    await openAndLoad();
    const before = feedCalls();
    fetch.mockImplementation(() => new Promise(() => {}));
    vi.setSystemTime(START + 31 * MIN);
    setVisibility("visible");
    await waitFor(() => expect(feedCalls()).toBe(before * 2));
    setVisibility("visible");
    await new Promise(r => setTimeout(r, 30));
    expect(feedCalls()).toBe(before * 2);
  });

  it("retries straight away if every feed failed last time", async () => {
    const working = fetch.getMockImplementation();
    fetch.mockImplementation((url) => url.startsWith("/api/feed") ? Promise.reject(new Error("offline")) : working(url));
    await openAndLoad();
    fetch.mockImplementation(working);
    setVisibility("visible");
    expect(await screen.findByText("Alpha Story")).toBeInTheDocument();
  });

  it("keeps a shuffled order, adding new stories at the end", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0); // two items: always swaps them
    await openAndLoad();
    const titles = () => screen.getAllByRole("link").map(a => a.textContent);
    fireEvent.click(screen.getByLabelText("Shuffle"));
    const shuffled = titles();
    const newest = new Date(new Date(FEED_ONE[0].pubDate).getTime() + HOUR).toISOString();
    const withNew = [{ ...item("Gamma Story", "https://gamma.test/9", 0), pubDate: newest }, ...FEED_ONE];
    fetch.mockImplementation((url) => json({ status: "ok", items: url.includes("one.test") ? withNew : [] }));
    vi.setSystemTime(START + 31 * MIN);
    setVisibility("visible");
    await screen.findByText("Gamma Story");
    expect(titles()).toEqual([...shuffled, "Gamma Story"]);
    fireEvent.click(screen.getByLabelText("Refresh feeds"));
    expect(titles()[0]).toBe("Gamma Story");
  });

  it("refreshes even if iOS suspended the app in the middle of loading", async () => {
    fetch.mockImplementation(() => new Promise(() => {})); // never settles
    render(<NewsDesk />);
    await waitFor(() => expect(feedCalls()).toBe(3));
    vi.setSystemTime(START + 60 * MIN);
    setVisibility("visible");
    await waitFor(() => expect(feedCalls()).toBe(6));
  });

  it("stops listening when unmounted", async () => {
    const { unmount } = await openAndLoad();
    const before = feedCalls();
    unmount();
    vi.setSystemTime(START + 60 * MIN);
    setVisibility("visible");
    await new Promise(r => setTimeout(r, 30));
    expect(feedCalls()).toBe(before);
  });
});

describe("Digest with nothing to pick from", () => {
  it("says so instead of ignoring the tap", async () => {
    localStorage.setItem("nd-dismissed", JSON.stringify(["one::https://alpha.test/1", "one::https://beta.test/2"]));
    render(<NewsDesk />);
    await screen.findByText("0 unread");
    fireEvent.click(screen.getByText("Digest"));
    expect(screen.getByRole("status")).toHaveTextContent("No unread articles to pick from");
    expect(callsTo("/api/digest").length).toBe(0);
  });
});
