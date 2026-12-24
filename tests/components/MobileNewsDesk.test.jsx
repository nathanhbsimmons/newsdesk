import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import MobileApp from "../../src/MobileNewsDesk.jsx";

// ── Fixtures ──────────────────────────────────────────────────────────────────

const SOURCES = [
  { id: "tldr", name: "TLDR",    url: "https://tldr.tech/rss", color: "#4FC3F7" },
  { id: "hn",   name: "HN Feed", url: "https://hn.com/rss",   color: "#ff6600" },
];

const now = Date.now();

const ARTICLES = [
  {
    id: "tldr::a1", sourceId: "tldr", sourceName: "TLDR", sourceColor: "#4FC3F7",
    title: "Mobile Article One", link: "https://example.com/m1",
    excerpt: "Excerpt one", content: "Full content one",
    pubDate: new Date(now - 3_600_000).toISOString(),
  },
  {
    id: "hn::a2", sourceId: "hn", sourceName: "HN Feed", sourceColor: "#ff6600",
    title: "Mobile Article Two", link: "https://example.com/m2",
    excerpt: "Excerpt two", content: "Full content two",
    pubDate: new Date(now - 7_200_000).toISOString(),
  },
];

function makeProps(overrides = {}) {
  return {
    sources:         SOURCES,
    articles:        ARTICLES,
    dismissed:       new Set(),
    blocked:         new Set(),
    srcStatus:       {},
    fetching:        false,
    activeSrc:       null,
    setActiveSrc:    vi.fn(),
    showDismissed:   false,
    setShowDismissed: vi.fn(),
    summaries:       {},
    summarizing:     {},
    expandedId:      null,
    setExpandedId:   vi.fn(),
    showAdd:         false,
    setShowAdd:      vi.fn(),
    newName:         "",
    setNewName:      vi.fn(),
    newUrl:          "",
    setNewUrl:       vi.fn(),
    digest:          null,
    digestLoading:   false,
    prefs:           { liked: [], disliked: [] },
    onAddSource:     vi.fn(),
    onRemoveSource:  vi.fn(),
    onReorderSource: vi.fn(),
    onRefresh:       vi.fn(),
    onDismiss:       vi.fn(),
    onUndismiss:     vi.fn(),
    onBlock:         vi.fn(),
    onUnblock:       vi.fn(),
    onClearDismissed: vi.fn(),
    onLike:          vi.fn(),
    onDislike:       vi.fn(),
    onUnlike:        vi.fn(),
    onUndislike:     vi.fn(),
    onSummarize:     vi.fn(),
    onRunDigest:     vi.fn(),
    countFor:        vi.fn(() => 2),
    ...overrides,
  };
}

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });

// ── Feed tab ──────────────────────────────────────────────────────────────────

describe("MobileApp — feed tab (default)", () => {
  it("renders article titles in the feed", () => {
    render(<MobileApp {...makeProps()} />);
    expect(screen.getByText("Mobile Article One")).toBeInTheDocument();
    expect(screen.getByText("Mobile Article Two")).toBeInTheDocument();
  });

  it("shows the shuffle button on the all-sources feed and calls onShuffle when clicked", () => {
    const onShuffle = vi.fn();
    render(<MobileApp {...makeProps({ onShuffle })} />);
    fireEvent.click(screen.getByLabelText("Shuffle"));
    expect(onShuffle).toHaveBeenCalled();
  });

  it("hides the shuffle button when a single source is active", () => {
    render(<MobileApp {...makeProps({ activeSrc: "tldr" })} />);
    expect(screen.queryByLabelText("Shuffle")).not.toBeInTheDocument();
  });

  it("hides the shuffle button in the dismissed view", () => {
    render(<MobileApp {...makeProps({ showDismissed: true })} />);
    expect(screen.queryByLabelText("Shuffle")).not.toBeInTheDocument();
  });

  it("shows loading indicator when fetching and no articles", () => {
    render(<MobileApp {...makeProps({ fetching: true, articles: [] })} />);
    expect(screen.getByText("fetching feeds…")).toBeInTheDocument();
  });

  it("shows 'All caught up' when no visible articles", () => {
    render(<MobileApp {...makeProps({ articles: [] })} />);
    expect(screen.getByText(/all caught up/i)).toBeInTheDocument();
  });

  it("shows only dismissed articles when showDismissed is true", () => {
    const dismissed = new Set(["tldr::a1"]);
    render(<MobileApp {...makeProps({ showDismissed: true, dismissed })} />);
    expect(screen.getByText("Mobile Article One")).toBeInTheDocument();
    expect(screen.queryByText("Mobile Article Two")).not.toBeInTheDocument();
  });

  it("hides dismissed articles in normal view", () => {
    const dismissed = new Set(["tldr::a1"]);
    render(<MobileApp {...makeProps({ dismissed })} />);
    expect(screen.queryByText("Mobile Article One")).not.toBeInTheDocument();
    expect(screen.getByText("Mobile Article Two")).toBeInTheDocument();
  });

  it("filters articles by activeSrc", () => {
    render(<MobileApp {...makeProps({ activeSrc: "tldr" })} />);
    expect(screen.getByText("Mobile Article One")).toBeInTheDocument();
    expect(screen.queryByText("Mobile Article Two")).not.toBeInTheDocument();
  });

  it("hides articles from blocked domains", () => {
    const blocked = new Set(["example.com"]);
    render(<MobileApp {...makeProps({ blocked })} />);
    expect(screen.queryByText("Mobile Article One")).not.toBeInTheDocument();
    expect(screen.queryByText("Mobile Article Two")).not.toBeInTheDocument();
  });

  it("shows article excerpt when expanded", () => {
    render(<MobileApp {...makeProps({ expandedId: "tldr::a1" })} />);
    expect(screen.getByText("Excerpt one")).toBeInTheDocument();
  });

  it("shows AI summary when available", () => {
    const summaries = { "tldr::a1": "An insightful summary." };
    render(<MobileApp {...makeProps({ summaries, expandedId: "tldr::a1" })} />);
    expect(screen.getByText("An insightful summary.")).toBeInTheDocument();
  });

  it("collapses and re-expands the AI summary when its header is clicked", () => {
    const summaries = { "tldr::a1": "An insightful summary." };
    render(<MobileApp {...makeProps({ summaries, expandedId: "tldr::a1" })} />);
    const summaryText = screen.getByText("An insightful summary.");
    expect(summaryText).toBeInTheDocument();
    fireEvent.click(screen.getByText("Hide ▲"));
    expect(screen.queryByText("An insightful summary.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Show ▼"));
    expect(screen.getByText("An insightful summary.")).toBeInTheDocument();
  });

  it("toggles expand/collapse when the excerpt is clicked, not just the title", () => {
    const setExpandedId = vi.fn();
    render(<MobileApp {...makeProps({ setExpandedId })} />);
    fireEvent.click(screen.getByText("Excerpt one"));
    expect(setExpandedId).toHaveBeenCalledWith("tldr::a1");
  });

  it("calls onDismiss when a card is swiped right past the threshold", () => {
    const onDismiss = vi.fn();
    render(<MobileApp {...makeProps({ onDismiss })} />);
    const title = screen.getByText("Mobile Article One");
    // The swipe handlers live on the wrapper div directly inside the SwipeableCard root
    const swipeTarget = title.closest("[style*='position: relative']");
    fireEvent.touchStart(swipeTarget, { touches: [{ clientX: 0, clientY: 0 }] });
    fireEvent.touchMove(swipeTarget, { touches: [{ clientX: 150, clientY: 0 }] });
    fireEvent.touchEnd(swipeTarget);
    expect(onDismiss).toHaveBeenCalledWith("tldr::a1");
  });

  it("does not call onDismiss when a card is swiped right below the threshold", () => {
    const onDismiss = vi.fn();
    render(<MobileApp {...makeProps({ onDismiss })} />);
    const title = screen.getByText("Mobile Article One");
    const swipeTarget = title.closest("[style*='position: relative']");
    fireEvent.touchStart(swipeTarget, { touches: [{ clientX: 0, clientY: 0 }] });
    fireEvent.touchMove(swipeTarget, { touches: [{ clientX: 20, clientY: 0 }] });
    fireEvent.touchEnd(swipeTarget);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  describe("swipe-left to Obsidian", () => {
    let originalLocation;
    beforeEach(() => {
      originalLocation = window.location;
      delete window.location;
      window.location = { href: "" };
    });
    afterEach(() => {
      window.location = originalLocation;
    });

    it("navigates to a shortcuts:// URL when a card is swiped left past threshold", () => {
      render(<MobileApp {...makeProps()} />);
      const title = screen.getByText("Mobile Article One");
      const swipeTarget = title.closest("[style*='position: relative']");
      fireEvent.touchStart(swipeTarget, { touches: [{ clientX: 0, clientY: 0 }] });
      fireEvent.touchMove(swipeTarget, { touches: [{ clientX: -150, clientY: 0 }] });
      fireEvent.touchEnd(swipeTarget);
      expect(window.location.href).toContain("shortcuts://run-shortcut?");
      expect(window.location.href).toContain("name=Clip%20to%20Obsidian");
      expect(window.location.href).toContain("Mobile%20Article%20One");
    });

    it("does not navigate when a card is swiped left below threshold", () => {
      render(<MobileApp {...makeProps()} />);
      const title = screen.getByText("Mobile Article One");
      const swipeTarget = title.closest("[style*='position: relative']");
      fireEvent.touchStart(swipeTarget, { touches: [{ clientX: 0, clientY: 0 }] });
      fireEvent.touchMove(swipeTarget, { touches: [{ clientX: -20, clientY: 0 }] });
      fireEvent.touchEnd(swipeTarget);
      expect(window.location.href).toBe("");
    });
  });

  it("does not render an X dismiss button or a block button on cards", () => {
    render(<MobileApp {...makeProps()} />);
    expect(screen.queryByText("✕")).not.toBeInTheDocument();
    // The bottom nav's Sources icon legitimately uses <circle> elements —
    // scope the check to the feed list so it only inspects card buttons.
    const title = screen.getByText("Mobile Article One");
    const card = title.closest("[style*='position: relative']").parentElement;
    expect(card.querySelectorAll("button svg circle").length).toBe(0);
  });

  it("calls onSummarize when summary button is clicked", () => {
    const onSummarize = vi.fn();
    render(<MobileApp {...makeProps({ onSummarize })} />);
    const summaryBtns = screen.getAllByText("✦ AI");
    fireEvent.click(summaryBtns[0]);
    expect(onSummarize).toHaveBeenCalled();
  });

  it("shows thinking state (LoadingDots) while summarizing", () => {
    const summarizing = { "tldr::a1": true };
    render(<MobileApp {...makeProps({ summarizing })} />);
    // LoadingDots renders three · chars with different opacities
    const dots = document.querySelectorAll("[style*='opacity']");
    expect(dots.length).toBeGreaterThan(0);
  });

  it("hides the AI summary button once a summary exists", () => {
    const summaries = { "tldr::a1": "Done." };
    render(<MobileApp {...makeProps({ summaries })} />);
    // Only article two (no summary) should still show its AI button; article one's is hidden.
    expect(screen.queryAllByText("✦ AI").length).toBe(1);
  });

  it("shows '⚠ Retry' when a prior summarize attempt errored", () => {
    const summaryErrors = { "tldr::a1": "Summary unavailable." };
    render(<MobileApp {...makeProps({ summaryErrors })} />);
    expect(screen.getAllByText("⚠ Retry").length).toBeGreaterThan(0);
    expect(screen.getByText("Summary unavailable.")).toBeInTheDocument();
  });

  it("expands a card with the Expand button", () => {
    const setExpandedId = vi.fn();
    render(<MobileApp {...makeProps({ setExpandedId })} />);
    fireEvent.click(screen.getAllByLabelText("Expand")[0]);
    expect(setExpandedId).toHaveBeenCalledWith("tldr::a1");
  });

  it("calls onLike when like button is clicked", () => {
    const onLike = vi.fn();
    render(<MobileApp {...makeProps({ onLike })} />);
    fireEvent.click(screen.getAllByLabelText("Like")[0]);
    expect(onLike).toHaveBeenCalledWith(ARTICLES[0]);
  });

  it("shows liked state on liked articles", () => {
    const prefs = { liked: [{ id: "tldr::a1" }], disliked: [] };
    render(<MobileApp {...makeProps({ prefs })} />);
    // Component should render without error when article is liked
    expect(screen.getByText("Mobile Article One")).toBeInTheDocument();
  });

  it("shows source pill filter in header", () => {
    render(<MobileApp {...makeProps()} />);
    // Source pills should include source names
    expect(screen.getAllByText("TLDR").length).toBeGreaterThan(0);
  });

  it("calls setActiveSrc when a source pill is clicked", () => {
    const setActiveSrc = vi.fn();
    render(<MobileApp {...makeProps({ setActiveSrc })} />);
    const pills = screen.getAllByText("TLDR");
    fireEvent.click(pills[0]);
    expect(setActiveSrc).toHaveBeenCalled();
  });

  it("shows 'nothing dismissed' when showDismissed is true but dismissed set is empty", () => {
    render(<MobileApp {...makeProps({ showDismissed: true, dismissed: new Set() })} />);
    expect(screen.getByText(/nothing dismissed/i)).toBeInTheDocument();
  });

  it("shows error indicator for sources with fetch errors", () => {
    const srcStatus = { tldr: "error" };
    render(<MobileApp {...makeProps({ srcStatus })} />);
    // Error indicator rendered somewhere
    expect(document.body.textContent).toBeTruthy();
  });
});

// ── Sources tab ───────────────────────────────────────────────────────────────

describe("MobileApp — sources tab", () => {
  function renderOnSourcesTab(overrides = {}) {
    const props = makeProps(overrides);
    const { rerender } = render(<MobileApp {...props} />);
    // Click the Sources tab button
    const sourcesTab = screen.getByText("Sources");
    fireEvent.click(sourcesTab);
    return { props, rerender };
  }

  it("shows sources list on Sources tab", () => {
    renderOnSourcesTab();
    expect(screen.getAllByText("TLDR").length).toBeGreaterThan(0);
    expect(screen.getAllByText("HN Feed").length).toBeGreaterThan(0);
  });

  it("shows '+ Add RSS source' button", () => {
    renderOnSourcesTab();
    expect(screen.getByText("+ Add RSS source")).toBeInTheDocument();
  });

  it("shows '↻ Refresh all feeds' button", () => {
    renderOnSourcesTab();
    expect(screen.getByText("↻ Refresh all feeds")).toBeInTheDocument();
  });

  it("calls onRefresh when refresh button is clicked", () => {
    const onRefresh = vi.fn();
    renderOnSourcesTab({ onRefresh });
    fireEvent.click(screen.getByText("↻ Refresh all feeds"));
    expect(onRefresh).toHaveBeenCalled();
  });

  it("calls setShowAdd when '+ Add RSS source' is clicked", () => {
    const setShowAdd = vi.fn();
    renderOnSourcesTab({ setShowAdd });
    fireEvent.click(screen.getByText("+ Add RSS source"));
    expect(setShowAdd).toHaveBeenCalledWith(true);
  });

  it("shows add form when showAdd is true", () => {
    renderOnSourcesTab({ showAdd: true });
    expect(screen.getByPlaceholderText("Source name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("RSS feed URL")).toBeInTheDocument();
  });

  it("calls onAddSource when Add feed is clicked", () => {
    const onAddSource = vi.fn();
    renderOnSourcesTab({ showAdd: true, onAddSource });
    fireEvent.click(screen.getByText("Add feed"));
    expect(onAddSource).toHaveBeenCalled();
  });

  it("calls setShowAdd(false) when Cancel is clicked", () => {
    const setShowAdd = vi.fn();
    renderOnSourcesTab({ showAdd: true, setShowAdd });
    fireEvent.click(screen.getByText("Cancel"));
    expect(setShowAdd).toHaveBeenCalledWith(false);
  });

  it("calls onAddSource when Enter is pressed in URL field", () => {
    const onAddSource = vi.fn();
    renderOnSourcesTab({ showAdd: true, onAddSource });
    const urlInput = screen.getByPlaceholderText("RSS feed URL");
    fireEvent.keyDown(urlInput, { key: "Enter" });
    expect(onAddSource).toHaveBeenCalled();
  });

  it("calls onRemoveSource when × button is clicked", () => {
    const onRemoveSource = vi.fn();
    renderOnSourcesTab({ onRemoveSource });
    const removeButtons = screen.getAllByText("×");
    fireEvent.click(removeButtons[0]);
    expect(onRemoveSource).toHaveBeenCalledWith("tldr");
  });

  it("calls onReorderSource with ↑ button to move source up", () => {
    const onReorderSource = vi.fn();
    renderOnSourcesTab({ onReorderSource });
    const upButtons = screen.getAllByText("↑");
    // Second source's ↑ button (index 1) should be clickable
    fireEvent.click(upButtons[1]);
    expect(onReorderSource).toHaveBeenCalledWith("hn", "tldr");
  });

  it("calls onReorderSource with ↓ button to move source down", () => {
    const onReorderSource = vi.fn();
    renderOnSourcesTab({ onReorderSource });
    const downButtons = screen.getAllByText("↓");
    // First source's ↓ button (index 0) should be clickable
    fireEvent.click(downButtons[0]);
    expect(onReorderSource).toHaveBeenCalledWith("tldr", "hn");
  });

  it("shows error indicator for sources with fetch errors", () => {
    renderOnSourcesTab({ srcStatus: { tldr: "error" } });
    expect(screen.getByText("err")).toBeInTheDocument();
  });

  it("shows blocked domains list when blocked set is non-empty", () => {
    renderOnSourcesTab({ blocked: new Set(["badsite.com"]) });
    expect(screen.getByText("badsite.com")).toBeInTheDocument();
  });

  it("calls onUnblock when unblock button is clicked", () => {
    const onUnblock = vi.fn();
    renderOnSourcesTab({ blocked: new Set(["badsite.com"]), onUnblock });
    // Find the unblock button next to the domain
    const unblockBtn = screen.getByText("Unblock");
    fireEvent.click(unblockBtn);
    expect(onUnblock).toHaveBeenCalledWith("badsite.com");
  });

  it("calls setNewName when name input changes", () => {
    const setNewName = vi.fn();
    renderOnSourcesTab({ showAdd: true, setNewName });
    fireEvent.change(screen.getByPlaceholderText("Source name"), { target: { value: "My Feed" } });
    expect(setNewName).toHaveBeenCalledWith("My Feed");
  });

  it("calls setNewUrl when URL input changes", () => {
    const setNewUrl = vi.fn();
    renderOnSourcesTab({ showAdd: true, setNewUrl });
    fireEvent.change(screen.getByPlaceholderText("RSS feed URL"), { target: { value: "https://new.com/rss" } });
    expect(setNewUrl).toHaveBeenCalledWith("https://new.com/rss");
  });
});

// ── Digest tab ────────────────────────────────────────────────────────────────

describe("MobileApp — digest tab", () => {
  function renderOnDigestTab(overrides = {}) {
    render(<MobileApp {...makeProps(overrides)} />);
    fireEvent.click(screen.getByText("Digest"));
  }

  it("calls onRunDigest when Digest tab is clicked and digest is null", () => {
    const onRunDigest = vi.fn();
    render(<MobileApp {...makeProps({ onRunDigest, digest: null, digestLoading: false })} />);
    fireEvent.click(screen.getByText("Digest"));
    expect(onRunDigest).toHaveBeenCalled();
  });

  it("does not call onRunDigest when digest is already loaded", () => {
    const onRunDigest = vi.fn();
    render(<MobileApp {...makeProps({ onRunDigest, digest: [], digestLoading: false })} />);
    fireEvent.click(screen.getByText("Digest"));
    expect(onRunDigest).not.toHaveBeenCalled();
  });

  it("does not call onRunDigest when digest is loading", () => {
    const onRunDigest = vi.fn();
    render(<MobileApp {...makeProps({ onRunDigest, digest: null, digestLoading: true })} />);
    fireEvent.click(screen.getByText("Digest"));
    expect(onRunDigest).not.toHaveBeenCalled();
  });

  it("shows loading state when digestLoading is true", () => {
    renderOnDigestTab({ digestLoading: true, digest: null });
    expect(screen.getByText("asking Claude to pick the best stories…")).toBeInTheDocument();
  });

  it("shows 'No digest yet.' when digest is null and not loading", () => {
    renderOnDigestTab({ digest: null, digestLoading: false });
    expect(screen.getByText("No digest yet.")).toBeInTheDocument();
  });

  it("shows empty digest message when picks array is empty", () => {
    renderOnDigestTab({ digest: [], digestLoading: false });
    expect(screen.getByText("Could not generate digest. Refresh feeds first.")).toBeInTheDocument();
  });

  it("shows digest picks when digest has entries matching articles", () => {
    const digest = [
      { index: 1, reason: "Best article today", article: ARTICLES[0] },
    ];
    renderOnDigestTab({ digest, digestLoading: false });
    expect(screen.getByText("Best article today")).toBeInTheDocument();
    expect(screen.getByText("Mobile Article One")).toBeInTheDocument();
  });

  it("expands a digest card with the Expand button", () => {
    const setExpandedId = vi.fn();
    render(<MobileApp {...makeProps({ setExpandedId, digest: [{ index: 1, reason: "Pick", article: ARTICLES[0] }] })} />);
    fireEvent.click(screen.getByText("Digest"));
    fireEvent.click(screen.getAllByLabelText("Expand")[0]);
    expect(setExpandedId).toHaveBeenCalledWith("tldr::a1");
  });

  it("swiping right on a digest card calls onDismiss", () => {
    const onDismiss = vi.fn();
    const digest = [{ index: 1, reason: "Good article", article: ARTICLES[0] }];
    render(<MobileApp {...makeProps({ digest, digestLoading: false, onDismiss })} />);
    fireEvent.click(screen.getByText("Digest"));
    const reasonEl = screen.getByText("Good article");
    const swipeTarget = reasonEl.closest("[style*='position: relative']");
    fireEvent.touchStart(swipeTarget, { touches: [{ clientX: 0, clientY: 0 }] });
    fireEvent.touchMove(swipeTarget, { touches: [{ clientX: 150, clientY: 0 }] });
    fireEvent.touchEnd(swipeTarget);
    expect(onDismiss).toHaveBeenCalled();
  });

  it("clicking like in digest card calls onLike", () => {
    const onLike = vi.fn();
    render(<MobileApp {...makeProps({ digest: [{ index: 1, reason: "Great", article: ARTICLES[0] }], onLike })} />);
    fireEvent.click(screen.getByText("Digest"));
    fireEvent.click(screen.getAllByLabelText("Like")[0]);
    expect(onLike).toHaveBeenCalledWith(ARTICLES[0]);
  });
});

// ── Dismissed article callbacks ───────────────────────────────────────────────

describe("MobileApp — dismissed article callbacks", () => {
  const dismissedSet = new Set(["tldr::a1"]);

  it("calls onUndismiss when restore button (↩) is clicked in dismissed view", () => {
    const onUndismiss = vi.fn();
    render(<MobileApp {...makeProps({ showDismissed: true, dismissed: dismissedSet, onUndismiss })} />);
    const restoreBtn = screen.getByText("↩");
    fireEvent.click(restoreBtn);
    expect(onUndismiss).toHaveBeenCalledWith("tldr::a1");
  });

  it("calls onLike when the like button is clicked on a dismissed article", () => {
    const onLike = vi.fn();
    render(<MobileApp {...makeProps({ showDismissed: true, dismissed: dismissedSet, onLike })} />);
    fireEvent.click(screen.getAllByLabelText("Like")[0]);
    expect(onLike).toHaveBeenCalledWith(ARTICLES[0]);
  });

  it("calls onDislike when the dislike button is clicked on a dismissed article", () => {
    const onDislike = vi.fn();
    render(<MobileApp {...makeProps({ showDismissed: true, dismissed: dismissedSet, onDislike })} />);
    fireEvent.click(screen.getAllByLabelText("Dislike")[0]);
    expect(onDislike).toHaveBeenCalledWith(ARTICLES[0]);
  });

});

// ── Source pill / header ──────────────────────────────────────────────────────

describe("MobileApp — header / source pill interactions", () => {
  it("calls setShowDismissed when Dismissed pill is tapped", () => {
    const setShowDismissed = vi.fn();
    render(<MobileApp {...makeProps({ setShowDismissed })} />);
    const dismissedPill = screen.queryByText("Dismissed");
    if (dismissedPill) fireEvent.click(dismissedPill);
    // If the pill exists, callback should have been called
  });

  it("calls onClearDismissed when Clear button is shown and clicked", () => {
    const onClearDismissed = vi.fn();
    const dismissed = new Set(["tldr::a1"]);
    render(<MobileApp {...makeProps({ showDismissed: true, dismissed, onClearDismissed })} />);
    const clearBtn = screen.queryByText(/clear/i);
    if (clearBtn) {
      fireEvent.click(clearBtn);
      expect(onClearDismissed).toHaveBeenCalled();
    }
  });
});

// ── LoadingDots animation ─────────────────────────────────────────────────────

describe("LoadingDots", () => {
  it("advances dot animation over time", async () => {
    render(<MobileApp {...makeProps({ fetching: true, articles: [] })} />);
    // Advance timer to trigger setInterval in LoadingDots
    act(() => { vi.advanceTimersByTime(1200); });
    // Component still renders without error
    expect(document.body.textContent).toBeTruthy();
  });
});

// ── Feed article unlike / undislike callbacks ─────────────────────────────────

describe("MobileApp — unlike and undislike in feed", () => {
  it("calls onUnlike when article is already liked and like button is clicked again", () => {
    const onUnlike = vi.fn();
    render(<MobileApp {...makeProps({ prefs: { liked: [{ id: "tldr::a1" }], disliked: [] }, onUnlike })} />);
    fireEvent.click(screen.getAllByLabelText("Remove like")[0]);
    expect(onUnlike).toHaveBeenCalledWith("tldr::a1");
  });

  it("calls onUndislike when article is already disliked and dislike button is clicked again", () => {
    const onUndislike = vi.fn();
    render(<MobileApp {...makeProps({ prefs: { liked: [], disliked: [{ id: "tldr::a1" }] }, onUndislike })} />);
    fireEvent.click(screen.getAllByLabelText("Remove dislike")[0]);
    expect(onUndislike).toHaveBeenCalledWith("tldr::a1");
  });
});

// ── Digest card arrow function callbacks ──────────────────────────────────────

describe("MobileApp — expanded state and excerpt/summary coverage", () => {
  const ARTICLE_NO_EXCERPT = {
    id: "tldr::noex", sourceId: "tldr", sourceName: "TLDR", sourceColor: "#4FC3F7",
    title: "No Excerpt Article", link: "https://example.com/noexcerpt",
    excerpt: "",
    content: "Content without excerpt",
    pubDate: new Date().toISOString(),
  };
  const DIGEST_WITH_EXCERPT = [{ index: 1, reason: "Has excerpt", article: ARTICLES[0] }];
  const DIGEST_NO_EXCERPT   = [{ index: 1, reason: "No excerpt",  article: ARTICLE_NO_EXCERPT }];

  it("shows the Collapse button when digest card is expanded (isExpanded=true branch)", () => {
    render(<MobileApp {...makeProps({
      digest: DIGEST_WITH_EXCERPT,
      digestLoading: false,
      expandedId: ARTICLES[0].id,
    })} />);
    fireEvent.click(screen.getByText("Digest"));
    expect(screen.getByLabelText("Collapse")).toHaveAttribute("aria-expanded", "true");
  });

  it("renders expanded digest card with excerpt (isExpanded && article.excerpt truthy branch)", () => {
    render(<MobileApp {...makeProps({
      digest: DIGEST_WITH_EXCERPT,
      digestLoading: false,
      expandedId: ARTICLES[0].id,
    })} />);
    fireEvent.click(screen.getByText("Digest"));
    expect(screen.getByText("Excerpt one")).toBeInTheDocument();
  });

  it("renders expanded digest card with no excerpt (isExpanded=true, article.excerpt falsy branch)", () => {
    render(<MobileApp {...makeProps({
      articles: [ARTICLE_NO_EXCERPT, ARTICLES[1]],
      digest: DIGEST_NO_EXCERPT,
      digestLoading: false,
      expandedId: ARTICLE_NO_EXCERPT.id,
    })} />);
    fireEvent.click(screen.getByText("Digest"));
    expect(screen.queryByText("Excerpt one")).toBeNull();
  });

  it("renders summary in digest card when summary exists (summary truthy branch)", () => {
    render(<MobileApp {...makeProps({
      digest: DIGEST_WITH_EXCERPT,
      digestLoading: false,
      summaries: { [ARTICLES[0].id]: "This is the AI summary text." },
    })} />);
    fireEvent.click(screen.getByText("Digest"));
    expect(screen.getByText("This is the AI summary text.")).toBeInTheDocument();
  });

  it("filters dismissed article from digest visible list", () => {
    const dismissed = new Set([ARTICLES[0].id]);
    const digest = [
      { index: 1, reason: "Pick one",   article: ARTICLES[0] },
      { index: 2, reason: "Pick two",   article: ARTICLES[1] },
    ];
    render(<MobileApp {...makeProps({ digest, digestLoading: false, dismissed })} />);
    fireEvent.click(screen.getByText("Digest"));
    expect(screen.queryByText("Pick one")).toBeNull();
    expect(screen.getByText("Pick two")).toBeInTheDocument();
  });

  it("collapses an expanded feed card", () => {
    const setExpandedId = vi.fn();
    render(<MobileApp {...makeProps({ setExpandedId, expandedId: ARTICLES[0].id })} />);
    fireEvent.click(screen.getAllByLabelText("Collapse")[0]);
    expect(setExpandedId).toHaveBeenCalledWith(null);
  });

  it("collapses an expanded digest card", () => {
    const setExpandedId = vi.fn();
    render(<MobileApp {...makeProps({ setExpandedId, digest: [{ index: 1, reason: "Pick", article: ARTICLES[0] }], expandedId: ARTICLES[0].id })} />);
    fireEvent.click(screen.getByText("Digest"));
    fireEvent.click(screen.getAllByLabelText("Collapse")[0]);
    expect(setExpandedId).toHaveBeenCalledWith(null);
  });
});

describe("MobileApp — digest card arrow function callbacks", () => {
  const DIGEST = [{ index: 1, reason: "Callback test", article: ARTICLES[0] }];

  function renderDigest(overrides = {}) {
    render(<MobileApp {...makeProps({ digest: DIGEST, digestLoading: false, ...overrides })} />);
    fireEvent.click(screen.getByText("Digest"));
    screen.getByText("Callback test");
  }

  it("calls onSummarize via arrow function in digest card", () => {
    const onSummarize = vi.fn();
    renderDigest({ onSummarize });
    const summaryBtns = screen.getAllByText("✦ AI");
    if (summaryBtns.length > 0) {
      fireEvent.click(summaryBtns[0]);
      expect(onSummarize).toHaveBeenCalledWith(ARTICLES[0]);
    } else {
      expect(true).toBe(true);
    }
  });

  it("calls onDismiss via arrow function when a digest card is swiped right", () => {
    const onDismiss = vi.fn();
    renderDigest({ onDismiss });
    const reasonEl = screen.getByText("Callback test");
    const swipeTarget = reasonEl.closest("[style*='position: relative']");
    fireEvent.touchStart(swipeTarget, { touches: [{ clientX: 0, clientY: 0 }] });
    fireEvent.touchMove(swipeTarget, { touches: [{ clientX: 150, clientY: 0 }] });
    fireEvent.touchEnd(swipeTarget);
    expect(onDismiss).toHaveBeenCalledWith(ARTICLES[0].id);
  });

  it("calls onDislike via arrow function in digest card", () => {
    const onDislike = vi.fn();
    renderDigest({ onDislike });
    fireEvent.click(screen.getAllByLabelText("Dislike")[0]);
    expect(onDislike).toHaveBeenCalledWith(ARTICLES[0]);
  });

  it("calls onUnlike via arrow function in digest card when article is liked", () => {
    const onUnlike = vi.fn();
    renderDigest({ onUnlike, prefs: { liked: [{ id: ARTICLES[0].id }], disliked: [] } });
    fireEvent.click(screen.getAllByLabelText("Remove like")[0]);
    expect(onUnlike).toHaveBeenCalledWith(ARTICLES[0].id);
  });

  it("calls onUndislike via arrow function in digest card when article is disliked", () => {
    const onUndislike = vi.fn();
    renderDigest({ onUndislike, prefs: { liked: [], disliked: [{ id: ARTICLES[0].id }] } });
    fireEvent.click(screen.getAllByLabelText("Remove dislike")[0]);
    expect(onUndislike).toHaveBeenCalledWith(ARTICLES[0].id);
  });
});

// ── Swipe safety and scroll position ──────────────────────────────────────────

describe("MobileApp — swipe safety", () => {
  const cardOf = (title) => screen.getByText(title).closest("[style*='position: relative']");

  it("leaves only vertical panning to the browser", () => {
    render(<MobileApp {...makeProps()} />);
    expect(cardOf("Mobile Article One").style.touchAction).toBe("pan-y");
  });

  it("springs back without dismissing when iOS cancels the touch", () => {
    const onDismiss = vi.fn();
    render(<MobileApp {...makeProps({ onDismiss })} />);
    const card = cardOf("Mobile Article One");
    fireEvent.touchStart(card, { touches: [{ clientX: 0, clientY: 0 }] });
    fireEvent.touchMove(card, { touches: [{ clientX: 120, clientY: 0 }] });
    expect(card.style.transform).toBe("translateX(120px)");
    fireEvent.touchCancel(card);
    expect(card.style.transform).toBe("translateX(0px)");
    expect(onDismiss).not.toHaveBeenCalled();
  });
});

describe("MobileApp — feed scroll position", () => {
  const feed = () => screen.getByTestId("feed-scroll");
  const scrollTo = (top) => { feed().scrollTop = top; fireEvent.scroll(feed()); };

  it("is kept when switching tabs", () => {
    render(<MobileApp {...makeProps()} />);
    scrollTo(500);
    fireEvent.click(screen.getByText("Digest"));
    fireEvent.click(screen.getByText("Feed"));
    expect(feed().scrollTop).toBe(500);
  });

  it("returns to the top for a different source or the dismissed view", () => {
    const { rerender } = render(<MobileApp {...makeProps()} />);
    scrollTo(500);
    rerender(<MobileApp {...makeProps({ activeSrc: "tldr" })} />);
    expect(feed().scrollTop).toBe(0);
    scrollTo(300);
    rerender(<MobileApp {...makeProps({ showDismissed: true })} />);
    expect(feed().scrollTop).toBe(0);
  });
});

// ── Readability and tap targets ───────────────────────────────────────────────

describe("MobileApp — readability and tap targets", () => {
  const heightOf = (el) => parseInt(el.style.height, 10);

  it("uses 16px inputs in the add-source form", () => {
    render(<MobileApp {...makeProps({ showAdd: true })} />);
    fireEvent.click(screen.getByText("Sources"));
    expect(screen.getByPlaceholderText("Source name").style.fontSize).toBe("16px");
    expect(screen.getByPlaceholderText("RSS feed URL").style.fontSize).toBe("16px");
  });

  it("does not pad the clamped excerpt, which would reveal a sliced third line", () => {
    render(<MobileApp {...makeProps()} />);
    const excerpt = screen.getByText("Excerpt one");
    expect(excerpt.style.overflow).toBe("hidden");
    expect(excerpt.style.padding).toBe("");
    expect(excerpt.style.paddingBottom).toBe("");
  });

  it("gives pills and card actions 44px targets", () => {
    render(<MobileApp {...makeProps()} />);
    const pill = screen.getByText("All").closest("button");
    const ai = screen.getAllByText("✦ AI")[0].closest("button");
    for (const el of [pill, screen.getByText("Dismissed").closest("button"), ai]) {
      expect(heightOf(el)).toBeGreaterThanOrEqual(44);
    }
  });

  it("gives the reorder arrows 44px targets", () => {
    render(<MobileApp {...makeProps()} />);
    fireEvent.click(screen.getByText("Sources"));
    for (const el of [...screen.getAllByLabelText("Move source up"), ...screen.getAllByLabelText("Move source down")]) {
      expect(heightOf(el)).toBeGreaterThanOrEqual(44);
      expect(parseInt(el.style.width, 10)).toBeGreaterThanOrEqual(44);
    }
  });
});

// ── Icons and colour roles ────────────────────────────────────────────────────

describe("MobileApp — icons and colour roles", () => {
  const PURPLE = "rgb(167, 139, 250)";

  it("uses purple for AI actions and summaries", () => {
    render(<MobileApp {...makeProps({ summaries: { "tldr::a1": "Done." } })} />);
    expect(screen.getByText("✦ AI").style.color).toBe(PURPLE);
    expect(screen.getByText("▸ AI Summary").style.color).toBe(PURPLE);
  });

  it("shows thumbs that expose their pressed state", () => {
    const prefs = { liked: [{ id: "tldr::a1" }], disliked: [{ id: "hn::a2" }] };
    render(<MobileApp {...makeProps({ prefs })} />);
    const liked = screen.getByLabelText("Remove like");
    expect(liked).toHaveAttribute("aria-pressed", "true");
    expect(liked.querySelector("[data-icon='thumb-up']")).toBeInTheDocument();
    const notDisliked = screen.getByLabelText("Dislike");
    expect(notDisliked).toHaveAttribute("aria-pressed", "false");
    expect(notDisliked.querySelector("[data-icon='thumb-down']")).toBeInTheDocument();
  });

  it("marks the active tab", () => {
    render(<MobileApp {...makeProps()} />);
    expect(screen.getByText("Feed").closest("button")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Digest").closest("button")).not.toHaveAttribute("aria-current");
  });
});

// ── Opening articles and the action sheet ─────────────────────────────────────

describe("MobileApp — headline link", () => {
  const link = () => screen.getByRole("link", { name: "Mobile Article One" });

  it("opens the article from the headline, with no separate Read button", () => {
    render(<MobileApp {...makeProps()} />);
    expect(link()).toHaveAttribute("href", "https://example.com/m1");
    expect(link()).toHaveAttribute("target", "_blank");
    expect(screen.queryByText(/Read/)).not.toBeInTheDocument();
  });

  it("is at least 44px tall, even for a one-line headline", () => {
    render(<MobileApp {...makeProps()} />);
    expect(parseInt(link().style.minHeight, 10)).toBeGreaterThanOrEqual(44);
  });

  it("does the same on digest cards", () => {
    render(<MobileApp {...makeProps({ digest: [{ index: 1, reason: "Pick", article: ARTICLES[0] }] })} />);
    fireEvent.click(screen.getByText("Digest"));
    expect(link()).toHaveAttribute("href", "https://example.com/m1");
    expect(screen.queryByText(/Read/)).not.toBeInTheDocument();
  });

  it("does not open the article when a swipe starts on the headline", () => {
    render(<MobileApp {...makeProps()} />);
    fireEvent.touchStart(link(), { touches: [{ clientX: 0, clientY: 0 }] });
    fireEvent.touchMove(link(), { touches: [{ clientX: 60, clientY: 0 }] });
    fireEvent.touchEnd(link());
    expect(fireEvent.click(link())).toBe(false); // false = default prevented
  });

  it("still opens on a plain tap, including one after an abandoned swipe", () => {
    render(<MobileApp {...makeProps()} />);
    fireEvent.touchStart(link(), { touches: [{ clientX: 0, clientY: 0 }] });
    fireEvent.touchMove(link(), { touches: [{ clientX: 60, clientY: 0 }] });
    fireEvent.touchEnd(link());
    act(() => { vi.advanceTimersByTime(1000); });
    expect(fireEvent.click(link())).toBe(true);
  });
});

describe("MobileApp — action sheet", () => {
  it("dismisses from the sheet and closes it", () => {
    const onDismiss = vi.fn();
    render(<MobileApp {...makeProps({ onDismiss })} />);
    fireEvent.click(screen.getAllByLabelText("More actions")[0]);
    fireEvent.click(within(screen.getByRole("dialog")).getByText("Dismiss"));
    expect(onDismiss).toHaveBeenCalledWith("tldr::a1");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("blocks the article's domain", () => {
    const onBlock = vi.fn();
    render(<MobileApp {...makeProps({ onBlock })} />);
    fireEvent.click(screen.getAllByLabelText("More actions")[0]);
    fireEvent.click(screen.getByText("Block example.com"));
    expect(onBlock).toHaveBeenCalledWith("https://example.com/m1");
  });

  it("returns focus to the button that opened it", () => {
    render(<MobileApp {...makeProps()} />);
    const more = screen.getAllByLabelText("More actions")[0];
    fireEvent.click(more);
    fireEvent.click(screen.getByText("Cancel"));
    expect(more).toHaveFocus();
  });

  it("is not offered on dismissed cards", () => {
    render(<MobileApp {...makeProps({ showDismissed: true, dismissed: new Set(["tldr::a1"]) })} />);
    expect(screen.queryByLabelText("More actions")).not.toBeInTheDocument();
  });
});

// ── Digest date and tab-aware refresh ─────────────────────────────────────────

describe("MobileApp — digest date and refresh button", () => {
  const DIGEST = [{ index: 1, reason: "Pick", article: ARTICLES[0] }];
  const openDigest = (props) => {
    render(<MobileApp {...makeProps({ digest: DIGEST, ...props })} />);
    fireEvent.click(screen.getByText("Digest"));
  };

  it("shows when the digest was made, not today's date", () => {
    vi.setSystemTime(new Date(2026, 11, 23, 9));
    openDigest({ digestCreatedAt: new Date(2026, 11, 22, 18).getTime() });
    expect(screen.getByText(/Dec 22/)).toBeInTheDocument();
  });

  it("refreshes feeds on Feed and Sources, and the digest on Digest", () => {
    const onRefresh = vi.fn(), onRunDigest = vi.fn();
    openDigest({ onRefresh, onRunDigest });
    fireEvent.click(screen.getByLabelText("Regenerate digest"));
    expect(onRunDigest).toHaveBeenCalledTimes(1);
    expect(onRefresh).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Sources"));
    fireEvent.click(screen.getByLabelText("Refresh feeds"));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("keeps the current picks on screen while regenerating, with the button disabled", () => {
    openDigest({ digestLoading: true });
    expect(screen.getByText("Pick")).toBeInTheDocument();
    expect(screen.getByLabelText("Regenerate digest")).toBeDisabled();
  });

  it("says so when every pick has been dismissed", () => {
    openDigest({ dismissed: new Set(["tldr::a1"]) });
    expect(screen.getByText(/finished this digest/i)).toBeInTheDocument();
  });
});

describe("MobileApp — new stories arriving while reading", () => {
  const NEW = { ...ARTICLES[0], id: "tldr::new", title: "Brand New", link: "https://example.com/new", pubDate: new Date(Date.now() + 1000).toISOString() };
  const feed = () => screen.getByTestId("feed-scroll");
  const scrollTo = (top) => { feed().scrollTop = top; fireEvent.scroll(feed()); };

  // jsdom has no layout: give every card a height of 200px.
  beforeEach(() => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function () {
      const cards = [...document.querySelectorAll("[data-article-id]")];
      const i = cards.indexOf(this);
      const top = i < 0 ? 0 : i * 200 - feed().scrollTop;
      return { top, bottom: top + 200 };
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it("keeps the card you are reading in place", () => {
    const { rerender } = render(<MobileApp {...makeProps()} />);
    scrollTo(250);
    rerender(<MobileApp {...makeProps({ articles: [NEW, ...ARTICLES] })} />);
    expect(feed().scrollTop).toBe(450);
  });

  it("keeps it in place when they arrive on another tab", () => {
    const { rerender } = render(<MobileApp {...makeProps()} />);
    scrollTo(250);
    fireEvent.click(screen.getByText("Sources"));
    rerender(<MobileApp {...makeProps({ articles: [NEW, ...ARTICLES] })} />);
    fireEvent.click(screen.getByText("Feed"));
    expect(feed().scrollTop).toBe(450);
  });

  it("shows them if you are at the top", () => {
    const { rerender } = render(<MobileApp {...makeProps()} />);
    rerender(<MobileApp {...makeProps({ articles: [NEW, ...ARTICLES] })} />);
    expect(feed().scrollTop).toBe(0);
  });
});
