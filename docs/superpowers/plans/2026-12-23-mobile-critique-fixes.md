# Mobile Critique Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the iPhone home-screen version of NewsDesk trustworthy (correct counts, undo, keeps your place), readable, and able to survive iOS closing it.

**Architecture:** `src/NewsDesk.jsx` keeps owning all state, persistence and network calls; `src/MobileNewsDesk.jsx` stays presentational and receives props. Article filtering moves into one function in `src/utils.js` used by both layouts and the digest. Colours and type sizes move to `src/mobileTheme.js`; the notice bar and action sheet go in `src/MobileOverlays.jsx`.

**Tech Stack:** React 18, inline styles, Vite 5, Vitest 4 + Testing Library (jsdom). No new dependencies.

**Spec:** the critique, restated here because it exists only in chat.

| # | Critique finding | Task |
|---|---|---|
| C1 | Mobile list ignores the paywall and language filters, so the badge and list disagree; the digest can pick hidden articles | 1 |
| C2 | Dismiss has no undo; × removes a source instantly | 2 |
| C3 | Page can scroll during a swipe | 3 |
| C4 | Switching tabs loses scroll position | 3 |
| C5 | Muted text 2.35:1, excerpts 3.2:1; 9–12px text; inputs under 16px | 4 |
| C6 | Sliced third line under excerpts | 4 |
| C7 | Pills 28px, Read/AI 33px, reorder arrows 40px | 4 |
| C8 | Orange/purple both mean AI; signal bars used for like/dislike | 5 |
| C9 | No way to block a domain; dismiss and clip are swipe-only | 6 |
| C10 | Opening an article needs a small button; action row is crowded | 6 |
| C11 | Summaries and digest lost on reload; digest always shows today's date | 7 |
| C12 | Refresh is boxed while Shuffle isn't; on Digest it refreshes feeds | 7 |
| C13 | Nothing refreshes when returning to the app | 8 |

## Global Constraints

- The target is the iPhone home-screen app. Desktop's appearance must not change; sharing the filter and state logic is fine.
- Text contrast at least 4.5:1. Tap targets at least 44×44px. Inputs at least 16px.
- Keep the existing gestures: swipe right dismisses, swipe left clips to Obsidian, both at 90px.
- No ✕ or block button directly on a card (an existing test pins this). Block lives in the action sheet.
- Every `localStorage` read and write stays inside `try/catch`, using the existing `nd-` key prefix.
- Do not edit the root `NewsDesk.jsx`; it is a stale copy. The app loads `src/NewsDesk.jsx`.
- Run one file: `npx vitest run <file>`. Run one test: add `-t "<name>"`. Full suite: `npm test`.

## Review Focus

1. Several quick dismissals in a row: Undo restores only the latest; the others stay dismissed. (Task 2)
2. A swipe interrupted by iOS (call, notification): the card springs back and nothing is dismissed. (Task 3)
3. A swipe that starts on the headline must not also open the article. (Task 6)
4. Regenerating the digest while offline: the previous digest stays. (Task 7)
5. Corrupt or full `localStorage`: the app still renders and works for the session. (Task 7)

---

### Task 1: One filter for list, badge and digest

**Files:** Modify `src/utils.js`, `src/NewsDesk.jsx`, `src/MobileNewsDesk.jsx`. Test `tests/utils.test.js`, `tests/components/NewsDesk.test.jsx`.

**Interfaces — Produces:** in `src/utils.js`:
- `getDomain(url: string): string | null` (moved; delete both local copies)
- `isArticleVisible(article, { dismissed: Set, blocked: Set, activeSrc: string | null }): boolean`

- [ ] **Step 1: Repair the three stale tests** in `describe("AI Summary")`. Commit history removed the button after success and replaced the error text on purpose, so the tests are wrong, not the app.
  - "shows '✓ Summarized'…" → rename "removes that card's AI button after completion": record the number of `✦ AI Summary` buttons, click the first, await `AI summary text.`, expect one fewer.
  - "shows 'Summary unavailable.'…" → rename "offers Retry on fetch error": `await screen.findByText("⚠ Retry")`.
  - Delete "does not call summarize again…"; there is no longer a button to click.
- [ ] **Step 2:** Run `npm test`. Expected: all pass. This is the baseline.
- [ ] **Step 3: Write failing tests.** In `tests/utils.test.js`, `isArticleVisible` returns false for each of: dismissed id, blocked domain, `https://www.bloomberg.com/x`, a Cyrillic title, a different `activeSrc`, a 15-day-old article with `activeSrc: null`. It returns true for that same 15-day-old article when `activeSrc` is its own source. In `NewsDesk.test.jsx`, at `innerWidth` 375, with one normal and one Bloomberg item per feed:

```js
expect(screen.queryByText("Bloomberg Item")).not.toBeInTheDocument();
expect(screen.getByText(/\d+ unread/).textContent).toBe(`${screen.getAllByLabelText("Like").length} unread`);
```

  Also assert the `/api/digest` request body contains no Bloomberg link.
- [ ] **Step 4:** Run both files. Expected: the new tests fail.
- [ ] **Step 5: Implement.** Replace the filter bodies in `countFor`, `allSourcesVisible`, desktop `filtered`, mobile `filtered`, and `unread` in `runDigest` (with `activeSrc: null`). The Dismissed view still shows every dismissed article, unfiltered.
- [ ] **Step 6:** Run `npm test`. Expected: PASS. Commit `Use one article filter for mobile, desktop and digest`.

### Task 2: Undo

**Files:** Create `src/MobileOverlays.jsx`, `tests/components/MobileOverlays.test.jsx`. Modify `src/NewsDesk.jsx`, `src/MobileNewsDesk.jsx`. Test `tests/components/NewsDesk.test.jsx`.

**Interfaces — Produces:**
- `NoticeBar({ notice, onClose })`, where `notice` is `{ id: number, message: string, onUndo?: () => void } | null`
- In `NewsDesk`: `showNotice(message: string, onUndo?: () => void): void`; props `notice` and `onCloseNotice` passed to `MobileApp`

- [ ] **Step 1: Write failing tests.**
  - `NoticeBar`: has `role="status"`; shows an "Undo" button only when `onUndo` exists; Undo calls `onUndo` then `onClose`; calls `onClose` after 5000ms; a new `id` restarts the 5000ms.
  - `NewsDesk` at 375px: swipe Alpha away, tap Undo, Alpha returns and `nd-dismissed` is `[]`.
  - Swipe Alpha then Beta, tap Undo: only Beta returns.
  - Remove the second source, tap Undo: it returns at the same position, and the last `/api/prefs` POST contains the original order.
  - Clear all dismissed, tap Undo: the dismissed set is restored.
- [ ] **Step 2:** Run both files. Expected: FAIL.
- [ ] **Step 3: Implement.** Make `dismiss`, `undismiss` and `removeSource` use functional state updates so Undo never writes back an old snapshot. Messages: `Dismissed`, `Removed <source name>`, `Restored all dismissed`. Place the bar directly above the bottom nav; its Undo button is 44px tall.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Commit `Add undo for dismiss, source removal and clear all`.

### Task 3: Reliable swipes and remembered scroll

**Files:** Modify `src/MobileNewsDesk.jsx`. Test `tests/components/MobileNewsDesk.test.jsx`.

- [ ] **Step 1: Write failing tests.**
  - The swipe surface has `style.touchAction === "pan-y"`.
  - `touchStart`, `touchMove` by 120px, `touchCancel`: `onDismiss` is not called and the transform is `translateX(0px)`.
  - Give the feed scroller `data-testid="feed-scroll"`. Set `scrollTop = 500`, fire `scroll`, go to Digest and back: `scrollTop` is 500.
  - Changing `activeSrc` or `showDismissed` sets `scrollTop` to 0.
- [ ] **Step 2:** Run the file. Expected: FAIL.
- [ ] **Step 3: Implement.** Remove the `preventDefault` call; React's touch listener is passive, so it only logs a warning. Add `onTouchCancel`. Hold the scroll offset in a ref in `MobileApp` and restore it in `useLayoutEffect`. Do not keep hidden tabs mounted, because that would duplicate text the tests query.
- [ ] **Step 4:** Run the file. Expected: PASS. Commit `Lock swipe axis and keep feed scroll position`.

### Task 4: Readability and tap targets

**Files:** Create `src/mobileTheme.js`, `tests/mobileTheme.test.js`. Modify `src/MobileNewsDesk.jsx`, `src/MobileOverlays.jsx`. Test `tests/components/MobileNewsDesk.test.jsx`.

**Interfaces — Produces:** `MC` (moved) and `TYPE = { title: 17, body: 15, meta: 12, label: 11, input: 16 }`.

New `MC` values; all others are unchanged:

| Token | Value | Use |
|---|---|---|
| `muted` | `#8a93a8` | timestamps, inactive pills and tabs, icons |
| `excerpt` | `#a3abbd` | article excerpts |
| `red` | `#f06a6a` | errors, dismiss label |

- [ ] **Step 1: Write failing tests.** With a WCAG contrast helper inside the test file, `muted`, `excerpt`, `text`, `accent`, `purple` and `red` each reach 4.5 on both `MC.bg` and `MC.surf`. In the component test: both inputs are `16px`; the excerpt's clamped element has no bottom padding; pills, Read, AI and the reorder arrows have a height of at least 44.
- [ ] **Step 2:** Run both files. Expected: FAIL.
- [ ] **Step 3: Implement.** Replace hard-coded `#4a5268` and `#5d6680` with tokens in the mobile files and set `.nd-inp::placeholder` to `#8a93a8`. Use `body` for excerpts, summaries and digest reasons, `meta` for times and pills, `label` for source badges and tab labels. Reduce excerpt and summary line height to 1.5. Move the excerpt's `0 16px 10px` padding to a wrapper around the clamped element. Pills keep a 30px visible capsule inside a 44px button.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Commit `Raise mobile contrast, type sizes and tap targets`.

### Task 5: Clear icons and one AI colour

**Files:** Modify `src/MobileNewsDesk.jsx`. Test `tests/components/MobileNewsDesk.test.jsx`.

- [ ] **Step 1: Write failing tests.** The `✦ AI` button and the AI Summary heading use `MC.purple`. Like and Dislike contain `data-icon="thumb-up"` and `data-icon="thumb-down"`, and expose `aria-pressed`. The active tab has `aria-current="page"`.
- [ ] **Step 2:** Run the file. Expected: FAIL.
- [ ] **Step 3: Implement.** Replace `SignalFull` and `SignalLow` with 18px outline thumb SVGs that fill when active. Keep the existing `aria-label`s. The summary panel uses the digest banner's purple tint and border. Orange stays for selection and the unread badge.
- [ ] **Step 4:** Run the file. Expected: PASS. Commit `Use thumbs for feedback and purple for AI`.

### Task 6: Headline opens the article; action sheet for the rest

**Files:** Modify `src/MobileNewsDesk.jsx`, `src/MobileOverlays.jsx`, `src/NewsDesk.jsx`. Test both component test files and `MobileOverlays.test.jsx`.

**Interfaces**
- Consumes: `getDomain` (Task 1), `showNotice` (Task 2)
- Produces: `ActionSheet({ article, onDismiss, onClip, onBlock, onClose })`, rendered when `article` is not null

- [ ] **Step 1: Write failing tests.**
  - The headline is a link to `article.link` with `target="_blank"`. Tapping the excerpt, or a button labelled `Expand` / `Collapse` with `aria-expanded`, calls `setExpandedId`.
  - The separate Read button is gone.
  - A 60px horizontal drag starting on the headline, followed by `click`: the click event is default-prevented.
  - A `More actions` button opens a `role="dialog"` with `Dismiss`, `Clip to Obsidian` and `Block example.com`. Each runs its handler, then closes. The backdrop, Cancel and Escape close it.
  - An article with an unparsable link shows no Block row. Dismissed cards have no More button.
  - In `NewsDesk` at 375px: blocking removes that domain's articles, and Undo brings them back.
- [ ] **Step 2:** Run the three files. Expected: FAIL.
- [ ] **Step 3: Implement.** Apply to feed and digest cards. Row order: `✦ AI`, spacer, thumbs, `•••`. Focus moves to the sheet's first action on open and returns to `•••` on close. Give the sheet bottom safe-area padding. Block's notice is `Blocked <domain>`.
- [ ] **Step 4: Update existing tests** that expand a card by clicking its headline; use the Expand button.
- [ ] **Step 5:** Run `npm test`. Expected: PASS. Commit `Open articles from the headline and add an action sheet`.

### Task 7: Save summaries and digest; tab-aware refresh

**Files:** Modify `src/NewsDesk.jsx`, `src/MobileNewsDesk.jsx`. Test both component test files.

**Interfaces — Produces:**
- `nd-summaries`: `{ [articleId]: { text: string, at: number } }`, newest 100 kept. The in-memory `summaries` prop stays `{ [id]: string }`.
- `nd-digest`: `{ createdAt: number, picks: Pick[] }`; new `MobileApp` prop `digestCreatedAt: number | null`

- [ ] **Step 1: Write failing tests.**
  - Summarise, unmount, render again: the summary shows with no second `/api/summarize` call. Same for the digest and `/api/digest`.
  - Saving a 101st summary drops the oldest.
  - A digest created on Dec 22 shows `Dec 22` when viewed on Dec 23.
  - With a saved digest, a failed or non-OK regenerate keeps the old picks and shows the notice `Couldn't update digest`. With no saved digest, the existing "Could not generate digest" message still shows.
  - With `nd-summaries` and `nd-digest` set to `"{bad"`, and with `setItem` throwing, the app renders and summarising still works.
  - On Digest the top-bar button is labelled `Regenerate digest`, calls `onRunDigest`, and is disabled while loading. On other tabs it is `Refresh feeds`.
- [ ] **Step 2:** Run both files. Expected: FAIL.
- [ ] **Step 3: Implement.** Do not clear the digest before the new one arrives; show the full-page spinner only when there is no previous digest, otherwise spin the top-bar icon. Remove the banner's Regenerate button and the refresh button's box.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Commit `Persist summaries and digest and make refresh tab-aware`.

### Task 8: Refresh on return, then verify on the phone

**Files:** Modify `src/NewsDesk.jsx`. Test `tests/components/NewsDesk.test.jsx`.

- [ ] **Step 1: Write failing tests** using fake timers and `visibilitychange`. Returning after 31 minutes refetches feeds; after 29 minutes does not; becoming hidden never does; returning while a fetch is running does not start another. The listener is removed on unmount. Returning never calls `/api/digest`.
- [ ] **Step 2:** Run the file. Expected: FAIL.
- [ ] **Step 3: Implement** with `STALE_MS = 30 * 60_000` and a ref updated when a fetch finishes with at least one successful source. Trigger the existing `tick`.
- [ ] **Step 4:** Run `npm test` and `npm run build`. Expected: both succeed. Commit `Refresh stale feeds when the app is reopened`.
- [ ] **Step 5: Check at 393×852 in a browser** with mocked `/api` routes: no sliced lines, badge equals card count, no console warnings, sheet and notice clear the bottom nav.
- [ ] **Step 6: Owner checks on the iPhone**, since these can't be proven here:
  - Vertical scrolling stays locked during a sideways swipe.
  - Focusing an input does not zoom the page.
  - Tapping a headline opens the article, and returning keeps the place in the feed.
  - Force-quitting and reopening keeps summaries and the digest.
  - Swipe-left and the sheet's Clip both reach Obsidian.
  - VoiceOver can dismiss an article through More actions.

  If testing on a preview deployment that shares the production Blob token, don't add, remove or reorder sources there: those changes sync to the real app.

## Decisions to confirm

1. **Tapping the headline opens the article** (Task 6). Today it expands the card. This removes the Read button, and the excerpt still expands on tap.
2. **Larger text means slightly fewer articles per screen** (Task 4). The plan favours readability.
3. **Summaries and digest are saved on the phone only**, not synced.

## Out of scope

- Removing a source leaves its already-downloaded articles in the feed until they age out. This is an existing bug, found while planning.
- Full-article Obsidian clips (`docs/TODO.md`).
- Desktop visual changes.
