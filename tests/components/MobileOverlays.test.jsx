import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { NoticeBar, ActionSheet } from "../../src/MobileOverlays.jsx";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
const advance = (ms) => act(() => { vi.advanceTimersByTime(ms); });

describe("NoticeBar", () => {
  it("announces the message and has no Undo without an undo action", () => {
    render(<NoticeBar notice={{ id: 1, message: "Saved" }} onClose={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
    expect(screen.queryByText("Undo")).not.toBeInTheDocument();
  });

  it("undoes, then closes", () => {
    const order = [];
    render(<NoticeBar notice={{ id: 1, message: "Dismissed", onUndo: () => order.push("undo") }}
      onClose={() => order.push("close")} />);
    fireEvent.click(screen.getByText("Undo"));
    expect(order).toEqual(["undo", "close"]);
  });

  it("closes itself after 5 seconds", () => {
    const onClose = vi.fn();
    render(<NoticeBar notice={{ id: 1, message: "Dismissed" }} onClose={onClose} />);
    advance(4999);
    expect(onClose).not.toHaveBeenCalled();
    advance(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("restarts the countdown for a new notice", () => {
    const onClose = vi.fn();
    const { rerender } = render(<NoticeBar notice={{ id: 1, message: "Dismissed" }} onClose={onClose} />);
    advance(4000);
    rerender(<NoticeBar notice={{ id: 2, message: "Dismissed" }} onClose={onClose} />);
    advance(4000);
    expect(onClose).not.toHaveBeenCalled();
    advance(1000);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("ActionSheet", () => {
  const article = { title: "Story", link: "https://www.example.com/a" };
  const setup = (over = {}) => {
    const calls = [];
    const on = (name) => () => calls.push(name);
    render(<ActionSheet article={article} onDismiss={on("dismiss")} onClip={on("clip")}
      onBlock={on("block")} onClose={on("close")} {...over} />);
    return calls;
  };

  it.each([
    ["Dismiss", "dismiss"], ["Clip to Obsidian", "clip"], ["Block example.com", "block"],
  ])("%s runs its action, then closes", (label, name) => {
    const calls = setup();
    fireEvent.click(screen.getByText(label));
    expect(calls).toEqual([name, "close"]);
  });

  it("closes from Cancel, the backdrop and Escape without acting", () => {
    const calls = setup();
    fireEvent.click(screen.getByText("Cancel"));
    fireEvent.click(screen.getByTestId("sheet-backdrop"));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(calls).toEqual(["close", "close", "close"]);
  });

  it("stays open when the sheet itself is tapped", () => {
    const calls = setup();
    fireEvent.click(screen.getByText("Story"));
    expect(calls).toEqual([]);
  });

  it("moves focus to the first action", () => {
    setup();
    expect(screen.getByText("Dismiss")).toHaveFocus();
  });

  it("omits Block when the link has no usable domain", () => {
    setup({ article: { title: "Story", link: "not a url" } });
    expect(screen.queryByText(/^Block/)).not.toBeInTheDocument();
  });

  it("renders nothing without an article", () => {
    setup({ article: null });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
